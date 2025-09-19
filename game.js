// 遊戲核心引擎
class Game {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.miniMapCanvas = document.getElementById('miniMapCanvas');
        this.miniMapCtx = this.miniMapCanvas.getContext('2d');

        this.gameState = 'menu'; // menu, playing, paused, shop, gameOver
        this.lastTime = 0;
        this.gameSpeed = 1;

        // 遊戲系統（先初始化系統）
        this.weaponSystem = new WeaponSystem();
        this.levelSystem = new LevelSystem();
        this.shopSystem = new ShopSystem();
        this.uiSystem = new UISystem();

        // 遊戲物件（系統初始化後再初始化物件）
        this.player = new Player(400, 300);
        this.enemies = [];
        this.bullets = [];
        this.particles = [];
        this.powerUps = [];
        this.bosses = [];

        // 輸入系統
        this.keys = {};
        this.mouse = { x: 0, y: 0, clicked: false };

        // 遊戲數據
        this.currentLevel = 1;
        this.enemiesSpawned = 0;
        this.enemiesKilled = 0;
        this.score = 0;
        this.gameStartTime = 0;
        this.totalCoinsCollected = 0;

        this.initEventListeners();
        this.initUI();
    }

    initEventListeners() {
        // 鍵盤事件
        document.addEventListener('keydown', (e) => {
            this.keys[e.key.toLowerCase()] = true;

            // ESC 暫停
            if (e.key === 'Escape' && this.gameState === 'playing') {
                this.pauseGame();
            }

            // 數字鍵切換武器
            if (e.key >= '1' && e.key <= '2') {
                this.player.switchWeapon(parseInt(e.key) - 1);
            }

            // R 重新裝彈
            if (e.key.toLowerCase() === 'r') {
                this.player.reload();
            }
        });

        document.addEventListener('keyup', (e) => {
            this.keys[e.key.toLowerCase()] = false;
        });

        // 滑鼠事件
        this.canvas.addEventListener('mousemove', (e) => {
            const rect = this.canvas.getBoundingClientRect();
            this.mouse.x = e.clientX - rect.left;
            this.mouse.y = e.clientY - rect.top;
        });

        this.canvas.addEventListener('mousedown', (e) => {
            if (this.gameState === 'playing') {
                this.mouse.clicked = true;
                this.player.startShooting();
            }
        });

        this.canvas.addEventListener('mouseup', (e) => {
            this.mouse.clicked = false;
            this.player.stopShooting();
        });

        // 防止右鍵選單
        this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    }

    initUI() {
        // 主選單按鈕
        const startBtn = document.getElementById('startButton');
        if (startBtn) {
            startBtn.addEventListener('click', () => {
                this.startGame();
            });
        } else {
            console.error("找不到開始按鈕元素");
        }

        const shopBtn = document.getElementById('shopButton');
        if (shopBtn) {
            shopBtn.addEventListener('click', () => {
                this.showShop();
            });
        } else {
            console.error("找不到商店按鈕元素");
        }

        const instructBtn = document.getElementById('instructionsButton');
        if (instructBtn) {
            instructBtn.addEventListener('click', () => {
                this.showInstructions();
            });
        } else {
            console.error("找不到說明按鈕元素");
        }

        // 遊戲內控制按鈕
        const pauseResumeButton = document.getElementById('pauseResumeButton');
        if (pauseResumeButton) {
            pauseResumeButton.addEventListener('click', () => {
                this.togglePause();
            });
        }

        // 武器槽點擊切換
        const weaponSlot1 = document.getElementById('weaponSlot1');
        const weaponSlot2 = document.getElementById('weaponSlot2');

        if (weaponSlot1) {
            weaponSlot1.addEventListener('click', () => {
                if (this.gameState === 'playing' && this.player && this.player.weapons[0]) {
                    this.player.switchWeapon(0);
                }
            });
            weaponSlot1.style.cursor = 'pointer';
        }

        if (weaponSlot2) {
            weaponSlot2.addEventListener('click', () => {
                if (this.gameState === 'playing' && this.player && this.player.weapons[1]) {
                    this.player.switchWeapon(1);
                }
            });
            weaponSlot2.style.cursor = 'pointer';
        }

        // 暫停選單按鈕
        document.getElementById('resumeButton').addEventListener('click', () => {
            this.resumeGame();
        });

        document.getElementById('shopInGameButton').addEventListener('click', () => {
            this.showShop();
        });

        document.getElementById('restartButton').addEventListener('click', () => {
            this.restartGame();
        });

        document.getElementById('mainMenuButton').addEventListener('click', () => {
            this.showMainMenu();
        });

        // 商店按鈕
        document.getElementById('closeShop').addEventListener('click', () => {
            this.closeShop();
        });

        // 遊戲結束選單按鈕
        document.getElementById('playAgainButton').addEventListener('click', () => {
            this.restartFromGameOver();
        });

        document.getElementById('gameOverToShop').addEventListener('click', () => {
            this.showShopFromGameOver();
        });

        document.getElementById('gameOverToMenu').addEventListener('click', () => {
            this.showMainMenuFromGameOver();
        });

        // 商店回到首頁按鈕
        const shopToMainMenuBtn = document.getElementById('shopToMainMenu');
        if (shopToMainMenuBtn) {
            shopToMainMenuBtn.addEventListener('click', () => {
                this.showMainMenu();
            });
        }

    }

    startGame() {
        this.gameState = 'playing';
        this.hideAllMenus();
        this.resetGame();

        // 設置遊戲開始時間
        this.gameStartTime = Date.now();

        this.levelSystem.startLevel(this.currentLevel);

        // 顯示遊戲控制按鈕
        this.showGameControls();

        // 重置渲染調試標誌
        this.renderDebugShown = false;

        // 更新暫停按鈕UI
        this.updatePauseButtonUI();

        // 強制執行一次渲染來確保畫面更新
        this.render();
    }

    pauseGame() {
        this.gameState = 'paused';
        document.getElementById('pauseMenu').classList.remove('hidden');
        this.updatePauseButtonUI();
    }

    resumeGame() {
        this.gameState = 'playing';
        document.getElementById('pauseMenu').classList.add('hidden');
        this.updatePauseButtonUI();
    }

    togglePause() {
        if (this.gameState === 'playing') {
            this.pauseGame();
        } else if (this.gameState === 'paused') {
            this.resumeGame();
        }
    }

    updatePauseButtonUI() {
        const pauseButton = document.getElementById('pauseResumeButton');
        const pauseIcon = document.getElementById('pauseIcon');
        const playIcon = document.getElementById('playIcon');

        if (!pauseButton || !pauseIcon || !playIcon) return;

        if (this.gameState === 'paused') {
            // 顯示播放圖示
            pauseIcon.style.display = 'none';
            playIcon.style.display = 'block';
            pauseButton.classList.add('paused');
            pauseButton.title = '繼續遊戲 (ESC)';
        } else {
            // 顯示暫停圖示
            pauseIcon.style.display = 'block';
            playIcon.style.display = 'none';
            pauseButton.classList.remove('paused');
            pauseButton.title = '暫停遊戲 (ESC)';
        }
    }

    showGameControls() {
        const gameControls = document.getElementById('gameControls');
        if (gameControls) {
            gameControls.style.display = 'flex';
        }
    }

    hideGameControls() {
        const gameControls = document.getElementById('gameControls');
        if (gameControls) {
            gameControls.style.display = 'none';
        }
    }

    restartGame() {
        this.resetGame();
        this.gameState = 'playing';
        this.hideAllMenus();
        this.levelSystem.startLevel(1);
    }

    showMainMenu() {
        this.gameState = 'menu';
        this.hideAllMenus();
        this.hideGameControls();
        document.getElementById('mainMenu').classList.remove('hidden');
    }

    showShop() {
        this.gameState = 'shop';
        this.hideAllMenus();

        const shopMenu = document.getElementById('shopMenu');
        if (shopMenu) {
            // 強制顯示商店選單
            shopMenu.style.display = 'block';
            shopMenu.classList.remove('hidden');
        } else {
            console.error("找不到shopMenu元素");
        }

        if (this.shopSystem) {
            // 立即更新商店顯示
            this.shopSystem.updateShopDisplay();
            // 再次延遲確保顯示
            setTimeout(() => {
                this.shopSystem.updateShopDisplay();
            }, 100);
        } else {
            console.error("shopSystem不存在");
        }

        console.log("商店選單已顯示");
    }

    closeShop() {
        document.getElementById('shopMenu').classList.add('hidden');
        if (this.gameState === 'shop') {
            this.gameState = 'menu';
            document.getElementById('mainMenu').classList.remove('hidden');
        } else {
            this.gameState = 'paused';
            document.getElementById('pauseMenu').classList.remove('hidden');
        }
    }

    showInstructions() {
        alert(`遊戲說明：

移動: WASD 或方向鍵
射擊: 滑鼠左鍵
重新裝彈: R鍵
武器切換: 1、2數字鍵
暫停: ESC鍵

目標: 清除所有敵人，收集金幣升級武器，挑戰30關！`);
    }

    hideAllMenus() {
        const mainMenu = document.getElementById('mainMenu');
        const pauseMenu = document.getElementById('pauseMenu');
        const shopMenu = document.getElementById('shopMenu');
        const gameOverMenu = document.getElementById('gameOverMenu');

        if (mainMenu) {
            mainMenu.classList.add('hidden');
        }
        if (pauseMenu) {
            pauseMenu.classList.add('hidden');
        }
        if (shopMenu) {
            shopMenu.classList.add('hidden');
            shopMenu.style.display = 'none';
        }
        if (gameOverMenu) {
            gameOverMenu.classList.add('hidden');
            gameOverMenu.style.display = 'none';
        }
    }

    showGameOver() {
        console.log("showGameOver被調用");
        this.gameState = 'gameOver';
        this.hideAllMenus();
        this.hideGameControls();

        // 計算遊戲統計
        const survivalTime = Math.floor((Date.now() - this.gameStartTime) / 1000);
        const minutes = Math.floor(survivalTime / 60);
        const seconds = survivalTime % 60;

        // 更新遊戲結束界面的統計數據
        const finalLevel = document.getElementById('finalLevel');
        const finalCoins = document.getElementById('finalCoins');
        const finalKills = document.getElementById('finalKills');
        const survivalTimeEl = document.getElementById('survivalTime');

        if (finalLevel) finalLevel.textContent = this.currentLevel;
        if (finalCoins) finalCoins.textContent = this.totalCoinsCollected;
        if (finalKills) finalKills.textContent = this.enemiesKilled;
        if (survivalTimeEl) survivalTimeEl.textContent = `${minutes}:${seconds.toString().padStart(2, '0')}`;

        // 顯示遊戲結束選單
        const gameOverMenu = document.getElementById('gameOverMenu');
        if (gameOverMenu) {
            gameOverMenu.style.display = 'block';
            gameOverMenu.classList.remove('hidden');
            console.log("gameOverMenu已顯示");
        } else {
            console.error("找不到gameOverMenu元素");
        }
    }

    restartFromGameOver() {
        this.resetGame();
        this.startGame();
    }

    showShopFromGameOver() {
        this.gameState = 'shop';
        this.hideAllMenus();
        this.showShop();
    }

    showMainMenuFromGameOver() {
        this.showMainMenu();
    }

    resetGame() {
        // 保存當前玩家的金幣和武器
        let savedCoins = 200; // 預設金幣
        let savedWeapons = [null, null]; // 預設武器槽

        if (this.player) {
            savedCoins = this.player.coins;
            savedWeapons = [...this.player.weapons]; // 複製武器陣列
        }

        this.player = new Player(400, 300);

        // 恢復玩家的金幣和武器
        this.player.coins = savedCoins;
        this.player.weapons = savedWeapons;

        // 確保武器系統初始化 - 如果沒有任何武器，至少給予預設武器
        if (this.weaponSystem) {
            if (!this.player.weapons[0]) {
                this.player.weapons[0] = this.weaponSystem.createWeapon('revolver');
            }
        }

        this.enemies = [];
        this.bullets = [];
        this.particles = [];
        this.powerUps = [];
        this.bosses = [];
        this.currentLevel = 1;
        this.enemiesSpawned = 0;
        this.enemiesKilled = 0;
        this.score = 0;
        this.totalCoinsCollected = 0;

        // 強制更新武器圖示
        setTimeout(() => {
            if (this.uiSystem && this.player.currentWeapon) {
                this.uiSystem.updateWeaponIcon(this.player.currentWeapon);
                console.log("強制更新武器圖示:", this.player.currentWeapon.name);
            }
        }, 100);
    }

    update(deltaTime) {
        if (this.gameState !== 'playing') return;

        // 確保deltaTime是有效數值
        if (!deltaTime || deltaTime > 0.1) deltaTime = 0.016; // 限制最大deltaTime

        // 更新玩家
        if (this.player) {
            this.player.update(deltaTime, this.keys, this.mouse);
        }

        // 更新敵人
        this.enemies.forEach((enemy, index) => {
            enemy.update(deltaTime, this.player);

            // 檢查敵人是否死亡
            if (enemy.health <= 0) {
                this.onEnemyKilled(enemy);
                this.enemies.splice(index, 1);
            }
        });

        // 更新Boss
        this.bosses.forEach((boss, index) => {
            boss.update(deltaTime, this.player);

            // 檢查Boss是否死亡
            if (!boss.isActive) {
                this.onBossKilled(boss);
                this.bosses.splice(index, 1);
            }
        });

        // 更新子彈
        this.bullets.forEach((bullet, index) => {
            bullet.update(deltaTime);

            // 檢查子彈碰撞
            this.checkBulletCollisions(bullet, index);

            // 移除超出邊界的子彈
            if (bullet.x < 0 || bullet.x > this.canvas.width ||
                bullet.y < 0 || bullet.y > this.canvas.height) {
                this.bullets.splice(index, 1);
            }
        });

        // 更新粒子效果
        this.particles.forEach((particle, index) => {
            particle.update(deltaTime);
            if (particle.life <= 0) {
                this.particles.splice(index, 1);
            }
        });

        // 檢查關卡完成
        this.levelSystem.checkLevelComplete();

        // 生成新敵人
        this.levelSystem.spawnEnemies(deltaTime);

        // 安全地更新UI
        if (this.uiSystem) {
            try {
                this.uiSystem.update();
            } catch (error) {
                console.warn("UI更新錯誤:", error.message);
            }
        }
    }

    checkBulletCollisions(bullet, bulletIndex) {
        if (bullet.owner === 'player') {
            // 玩家子彈打敵人
            this.enemies.forEach((enemy, enemyIndex) => {
                if (this.checkCollision(bullet, enemy)) {
                    enemy.takeDamage(bullet.damage);
                    this.createHitParticles(bullet.x, bullet.y);
                    this.bullets.splice(bulletIndex, 1);
                }
            });

            // 玩家子彈打Boss
            this.bosses.forEach((boss, bossIndex) => {
                if (this.checkCollision(bullet, boss)) {
                    boss.takeDamage(bullet.damage);
                    this.createHitParticles(bullet.x, bullet.y);
                    this.bullets.splice(bulletIndex, 1);
                }
            });
        } else {
            // 敵人子彈打玩家
            if (this.checkCollision(bullet, this.player)) {
                this.player.takeDamage(bullet.damage);
                this.createHitParticles(bullet.x, bullet.y);
                this.bullets.splice(bulletIndex, 1);
            }
        }
    }

    checkCollision(obj1, obj2) {
        const dx = obj1.x - obj2.x;
        const dy = obj1.y - obj2.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        return distance < (obj1.radius || 5) + (obj2.radius || 15);
    }

    onEnemyKilled(enemy) {
        this.enemiesKilled++;
        this.score += enemy.scoreValue;
        this.player.addExperience(enemy.expValue);
        this.player.addCoins(enemy.coinValue);

        // 創建死亡粒子效果
        this.createDeathParticles(enemy.x, enemy.y);
    }

    onBossKilled(boss) {
        this.enemiesKilled++; // Boss也算擊殺數
        this.score += boss.scoreValue;
        this.player.addExperience(boss.expValue);
        this.player.addCoins(boss.coinValue);

        // 創建更大的爆炸效果
        this.createBossDeathEffect(boss.x, boss.y);

        // Boss戰勝利提示
        this.showBossVictory(boss.name);
    }

    createHitParticles(x, y) {
        for (let i = 0; i < 5; i++) {
            this.particles.push(new Particle(x, y, 'hit'));
        }
    }

    createDeathParticles(x, y) {
        for (let i = 0; i < 10; i++) {
            this.particles.push(new Particle(x, y, 'death'));
        }
    }

    createBossDeathEffect(x, y) {
        // 創建大型爆炸效果
        for (let i = 0; i < 30; i++) {
            this.particles.push(new Particle(x, y, 'boss_death'));
        }
    }

    showBossVictory(bossName) {
        // 顯示Boss勝利訊息
        const victoryMessage = document.createElement('div');
        victoryMessage.textContent = `🏆 擊敗了 ${bossName}！`;
        victoryMessage.style.cssText = `
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            color: #ffaa00;
            font-size: 32px;
            font-weight: bold;
            text-shadow: 0 0 20px rgba(255, 170, 0, 0.8);
            pointer-events: none;
            z-index: 1000;
            animation: bossVictory 3s forwards;
        `;

        document.body.appendChild(victoryMessage);
        setTimeout(() => victoryMessage.remove(), 3000);
    }

    render() {
        if (!this.ctx) {
            console.error("Canvas context 不存在");
            return;
        }

        // 清空畫布
        this.ctx.fillStyle = '#111';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // 在任何狀態下都渲染一些內容來測試
        if (this.gameState === 'menu') {
            // 在選單狀態下顯示標題
            this.ctx.fillStyle = '#ff4444';
            this.ctx.font = '48px Arial';
            this.ctx.textAlign = 'center';
            this.ctx.fillText('槍戰英雄', this.canvas.width / 2, this.canvas.height / 2);
            return;
        }

        if (this.gameState === 'playing' || this.gameState === 'paused') {
            // 初次渲染時顯示調試信息
            if (!this.renderDebugShown) {
                console.log(`渲染遊戲物件: 玩家存在=${!!this.player}, 敵人數=${this.enemies.length}, 子彈數=${this.bullets.length}`);
                this.renderDebugShown = true;
            }

            // 渲染遊戲物件
            if (this.enemies && this.enemies.length > 0) {
                this.enemies.forEach(enemy => {
                    if (enemy && enemy.render) enemy.render(this.ctx);
                });
            }

            // 渲染Boss
            if (this.bosses && this.bosses.length > 0) {
                this.bosses.forEach(boss => {
                    if (boss && boss.render) boss.render(this.ctx);
                });
            }

            if (this.bullets && this.bullets.length > 0) {
                this.bullets.forEach(bullet => {
                    if (bullet && bullet.render) bullet.render(this.ctx);
                });
            }

            if (this.particles && this.particles.length > 0) {
                this.particles.forEach(particle => {
                    if (particle && particle.render) particle.render(this.ctx);
                });
            }

            if (this.powerUps && this.powerUps.length > 0) {
                this.powerUps.forEach(powerUp => {
                    if (powerUp && powerUp.render) powerUp.render(this.ctx);
                });
            }

            // 確保玩家被渲染
            if (this.player && this.player.render) {
                this.player.render(this.ctx);
            } else {
                console.error("玩家物件不存在或沒有render方法");
            }

            // 渲染小地圖
            this.renderMiniMap();
        }

        // 渲染暫停覆蓋
        if (this.gameState === 'paused') {
            this.ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
            this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        }
    }

    renderMiniMap() {
        this.miniMapCtx.fillStyle = '#000';
        this.miniMapCtx.fillRect(0, 0, 130, 130);

        const scale = 130 / 800;

        // 玩家位置
        this.miniMapCtx.fillStyle = '#00ff00';
        this.miniMapCtx.fillRect(
            this.player.x * scale - 1,
            this.player.y * scale - 1,
            2, 2
        );

        // 敵人位置
        this.miniMapCtx.fillStyle = '#ff0000';
        this.enemies.forEach(enemy => {
            this.miniMapCtx.fillRect(
                enemy.x * scale - 1,
                enemy.y * scale - 1,
                2, 2
            );
        });
    }

    gameLoop(currentTime) {
        const deltaTime = (currentTime - this.lastTime) / 1000;
        this.lastTime = currentTime;

        this.update(deltaTime);
        this.render();

        requestAnimationFrame((time) => this.gameLoop(time));
    }

    start() {
        console.log("啟動遊戲循環");
        this.lastTime = performance.now();
        this.gameLoop(this.lastTime);
        console.log("遊戲循環已啟動");
    }
}

// 玩家類
class Player {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.radius = 15;
        this.speed = 200;
        this.angle = 0;

        // 玩家屬性
        this.maxHealth = 100;
        this.health = 100;
        this.level = 1;
        this.experience = 0;
        this.experienceToNext = 100;
        this.coins = 200; // 起始金幣

        // 武器系統 (初始化後再設定)
        this.weapons = [null, null];
        this.currentWeaponIndex = 0;
        this.shooting = false;
        this.lastShotTime = 0;

        // 武器會在遊戲開始時初始化
    }

    get currentWeapon() {
        return this.weapons[this.currentWeaponIndex];
    }

    update(deltaTime, keys, mouse) {
        if (!keys || !mouse) return;

        // 移動
        let dx = 0, dy = 0;
        if (keys['w'] || keys['arrowup']) dy -= 1;
        if (keys['s'] || keys['arrowdown']) dy += 1;
        if (keys['a'] || keys['arrowleft']) dx -= 1;
        if (keys['d'] || keys['arrowright']) dx += 1;

        // 移除過多的調試信息

        // 正規化對角線移動
        if (dx !== 0 && dy !== 0) {
            dx *= 0.707;
            dy *= 0.707;
        }

        this.x += dx * this.speed * deltaTime;
        this.y += dy * this.speed * deltaTime;

        // 邊界檢查
        this.x = Math.max(this.radius, Math.min(800 - this.radius, this.x));
        this.y = Math.max(this.radius, Math.min(600 - this.radius, this.y));

        // 面向滑鼠
        this.angle = Math.atan2(mouse.y - this.y, mouse.x - this.x);

        // 射擊
        if (this.shooting && this.currentWeapon) {
            this.shoot(deltaTime);
        }

        // 自動重新裝彈
        if (this.currentWeapon && this.currentWeapon.currentAmmo === 0) {
            this.reload();
        }
    }

    startShooting() {
        this.shooting = true;
    }

    stopShooting() {
        this.shooting = false;
    }

    shoot(deltaTime) {
        if (!this.currentWeapon || this.currentWeapon.currentAmmo <= 0) return;

        const currentTime = performance.now();
        const timeSinceLastShot = currentTime - this.lastShotTime;

        if (timeSinceLastShot >= this.currentWeapon.fireRate) {
            // 創建子彈
            const bullet = new Bullet(
                this.x + Math.cos(this.angle) * 20,
                this.y + Math.sin(this.angle) * 20,
                this.angle,
                this.currentWeapon.bulletSpeed,
                this.currentWeapon.damage,
                'player'
            );

            game.bullets.push(bullet);
            this.currentWeapon.currentAmmo--;
            this.lastShotTime = currentTime;

            // 後座力效果
            this.x -= Math.cos(this.angle) * 2;
            this.y -= Math.sin(this.angle) * 2;
        }
    }

    reload() {
        if (this.currentWeapon && this.currentWeapon.currentAmmo < this.currentWeapon.maxAmmo) {
            this.currentWeapon.currentAmmo = this.currentWeapon.maxAmmo;
        }
    }

    switchWeapon(index) {
        if (index < this.weapons.length && this.weapons[index]) {
            const oldIndex = this.currentWeaponIndex;
            this.currentWeaponIndex = index;

            // 觸發武器切換動畫效果
            this.triggerWeaponSwitchEffect(oldIndex, index);
        } else {
            // 顯示無法切換的提示
            this.showWeaponSwitchFailure(index);
        }
    }

    showWeaponSwitchFailure(index) {
        const weaponInfo = document.getElementById('weaponInfo');
        if (weaponInfo) {
            // 紅色閃爍效果表示無法切換
            weaponInfo.style.borderColor = '#ff0000';
            weaponInfo.style.boxShadow = '0 4px 25px rgba(255, 0, 0, 0.6)';

            setTimeout(() => {
                weaponInfo.style.borderColor = '#ff4444';
                weaponInfo.style.boxShadow = '0 4px 20px rgba(255, 68, 68, 0.3)';
            }, 300);
        }

        console.log(`無法切換到武器槽 ${index + 1}: 沒有武器`);
    }

    triggerWeaponSwitchEffect(oldIndex, newIndex) {
        // 添加武器切換視覺效果
        const weaponInfo = document.getElementById('weaponInfo');
        const weaponDisplay = document.querySelector('.weapon-display');

        if (weaponInfo && weaponDisplay) {
            // 切換動畫
            weaponDisplay.style.transform = 'scale(1.1)';
            weaponDisplay.style.transition = 'transform 0.2s ease';

            // 閃爍效果
            weaponInfo.style.borderColor = '#ffaa00';
            weaponInfo.style.boxShadow = '0 4px 25px rgba(255, 170, 0, 0.6)';

            setTimeout(() => {
                weaponDisplay.style.transform = 'scale(1)';
                weaponInfo.style.borderColor = '#ff4444';
                weaponInfo.style.boxShadow = '0 4px 20px rgba(255, 68, 68, 0.3)';
            }, 200);
        }

        // 強制更新UI顯示
        if (game.uiSystem) {
            game.uiSystem.updateWeaponIcon(this.currentWeapon);
        }

        console.log(`武器切換: ${oldIndex + 1} -> ${newIndex + 1} (${this.currentWeapon?.name || '無'})`);
    }

    takeDamage(damage) {
        this.health -= damage;
        if (this.health <= 0) {
            this.health = 0;
            this.onDeath();
        }
    }

    addExperience(exp) {
        this.experience += exp;
        while (this.experience >= this.experienceToNext) {
            this.levelUp();
        }
    }

    addCoins(coins) {
        this.coins += coins;

        // 追蹤總金幣收集數量
        if (game) {
            game.totalCoinsCollected += coins;
        }

        // 播放金幣音效 (簡單的提示)
        this.showCoinEffect(coins);
    }

    showCoinEffect(coins) {
        const coinNotification = document.createElement('div');
        coinNotification.textContent = `+${coins} 金幣`;
        coinNotification.style.cssText = `
            position: fixed;
            top: 70%;
            left: 20%;
            color: #ffaa00;
            font-size: 16px;
            font-weight: bold;
            z-index: 1000;
            animation: coinFadeUp 1.5s forwards;
            pointer-events: none;
        `;

        document.body.appendChild(coinNotification);
        setTimeout(() => coinNotification.remove(), 1500);
    }

    levelUp() {
        this.experience -= this.experienceToNext;
        this.level++;
        this.experienceToNext = Math.floor(100 * this.level * 1.2);

        // 升級獎勵
        this.maxHealth += 10;
        this.health = this.maxHealth;
        this.speed += 5;

        // 升級通知
        this.showLevelUpNotification();
    }

    showLevelUpNotification() {
        // 簡單的升級提示
        const notification = document.createElement('div');
        notification.textContent = `升級! 等級 ${this.level}`;
        notification.style.cssText = `
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            background: #ffaa00;
            color: black;
            padding: 10px 20px;
            border-radius: 5px;
            font-size: 18px;
            z-index: 1000;
            animation: fadeOut 2s forwards;
        `;

        document.body.appendChild(notification);
        setTimeout(() => notification.remove(), 2000);
    }

    onDeath() {
        game.gameState = 'gameOver';
        game.showGameOver();
    }

    renderPlayerHero(ctx) {
        // 精英士兵設計 - 藍色軍裝的英雄角色

        // 身體軀幹 (深藍軍裝)
        ctx.fillStyle = '#1a3a5a';
        ctx.strokeStyle = '#0a2a4a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, 2, 10, 14, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // 軍裝細節線條
        ctx.strokeStyle = '#2a4a6a';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(-8, -5);
        ctx.lineTo(8, -5);
        ctx.moveTo(-6, 0);
        ctx.lineTo(6, 0);
        ctx.moveTo(-4, 5);
        ctx.lineTo(4, 5);
        ctx.stroke();

        // 肩章
        ctx.fillStyle = '#ffaa00';
        ctx.fillRect(-12, -8, 6, 4);
        ctx.fillRect(6, -8, 6, 4);

        // 頭部 (膚色)
        ctx.fillStyle = '#f4a460';
        ctx.strokeStyle = '#2a2a2a';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(0, -10, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // 戰術頭盔 (深藍色)
        ctx.fillStyle = '#1a2a4a';
        ctx.strokeStyle = '#0a1a3a';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(0, -10, 8, Math.PI, 2 * Math.PI);
        ctx.fill();
        ctx.stroke();

        // 護目鏡/戰術眼鏡
        ctx.fillStyle = '#0066cc';
        ctx.strokeStyle = '#004499';
        ctx.lineWidth = 1;
        ctx.fillRect(-6, -12, 12, 4);
        ctx.strokeRect(-6, -12, 12, 4);

        // 護目鏡反光效果
        ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.fillRect(-5, -11, 4, 1);
        ctx.fillRect(1, -11, 4, 1);

        // 當前武器渲染
        if (this.currentWeapon) {
            this.renderCurrentWeapon(ctx);
        } else {
            // 預設手槍
            this.renderDefaultPistol(ctx);
        }

        // 戰術背心
        ctx.fillStyle = '#2a2a2a';
        ctx.strokeStyle = '#1a1a1a';
        ctx.lineWidth = 1;
        ctx.fillRect(-8, -2, 16, 8);
        ctx.strokeRect(-8, -2, 16, 8);

        // 戰術背心口袋
        ctx.strokeStyle = '#3a3a3a';
        ctx.strokeRect(-6, -1, 5, 3);
        ctx.strokeRect(1, -1, 5, 3);
        ctx.strokeRect(-6, 3, 5, 2);
        ctx.strokeRect(1, 3, 5, 2);

        // 雙腿 (軍褲)
        ctx.fillStyle = '#2a4a2a';
        ctx.strokeStyle = '#1a3a1a';
        ctx.lineWidth = 1;
        ctx.fillRect(-6, 16, 5, 12);
        ctx.fillRect(1, 16, 5, 12);
        ctx.strokeRect(-6, 16, 5, 12);
        ctx.strokeRect(1, 16, 5, 12);

        // 軍靴
        ctx.fillStyle = '#1a1a1a';
        ctx.fillRect(-7, 28, 7, 4);
        ctx.fillRect(0, 28, 7, 4);

        // 等級徽章 (在頭盔上)
        ctx.fillStyle = '#ffaa00';
        ctx.font = 'bold 8px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(this.level.toString(), 0, -15);

        // 準心 (更精緻的瞄準器)
        ctx.strokeStyle = '#00ff00';
        ctx.lineWidth = 2;
        ctx.beginPath();
        // 十字準心
        ctx.moveTo(this.radius + 25, -4);
        ctx.lineTo(this.radius + 35, -4);
        ctx.moveTo(this.radius + 25, 4);
        ctx.lineTo(this.radius + 35, 4);
        ctx.moveTo(this.radius + 30, -8);
        ctx.lineTo(this.radius + 30, 8);
        ctx.stroke();

        // 準心中心點
        ctx.fillStyle = '#ff0000';
        ctx.beginPath();
        ctx.arc(this.radius + 30, 0, 1, 0, Math.PI * 2);
        ctx.fill();
    }

    renderCurrentWeapon(ctx) {
        const weapon = this.currentWeapon;

        // 根據武器類型渲染不同的武器
        switch(weapon.type) {
            case 'pistol':
                this.renderPistol(ctx, weapon);
                break;
            case 'rifle':
                this.renderRifle(ctx, weapon);
                break;
            case 'sniper':
                this.renderSniper(ctx, weapon);
                break;
            case 'shotgun':
                this.renderShotgun(ctx, weapon);
                break;
            default:
                this.renderDefaultPistol(ctx);
        }
    }

    renderDefaultPistol(ctx) {
        // 預設手槍
        ctx.fillStyle = '#444';
        ctx.strokeStyle = '#222';
        ctx.lineWidth = 1;
        ctx.fillRect(10, -3, 12, 6);
        ctx.strokeRect(10, -3, 12, 6);

        // 槍管
        ctx.fillRect(22, -1, 8, 2);

        // 握把
        ctx.fillStyle = '#654321';
        ctx.fillRect(8, -1, 4, 8);
        ctx.strokeRect(8, -1, 4, 8);

        // 玩家手臂
        ctx.strokeStyle = '#f4a460';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(8, 3);
        ctx.lineTo(10, -1);
        ctx.stroke();
    }

    renderPistol(ctx, weapon) {
        // 手槍渲染
        ctx.fillStyle = '#555';
        ctx.strokeStyle = '#333';
        ctx.lineWidth = 1;
        ctx.fillRect(10, -3, 12, 6);
        ctx.strokeRect(10, -3, 12, 6);

        ctx.fillRect(22, -1, 8, 2);

        ctx.fillStyle = '#654321';
        ctx.fillRect(8, -1, 4, 8);
        ctx.strokeRect(8, -1, 4, 8);

        ctx.strokeStyle = '#f4a460';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(8, 3);
        ctx.lineTo(10, -1);
        ctx.stroke();
    }

    renderRifle(ctx, weapon) {
        // 突擊步槍渲染
        ctx.fillStyle = '#2a2a2a';
        ctx.strokeStyle = '#1a1a1a';
        ctx.lineWidth = 1;
        ctx.fillRect(10, -4, 20, 8);
        ctx.strokeRect(10, -4, 20, 8);

        // 長槍管
        ctx.fillRect(30, -2, 15, 4);

        // 槍托
        ctx.fillStyle = '#654321';
        ctx.fillRect(5, -2, 8, 6);
        ctx.strokeRect(5, -2, 8, 6);

        // 雙手握持
        ctx.strokeStyle = '#f4a460';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(6, 2);
        ctx.lineTo(8, -1);
        ctx.moveTo(25, 1);
        ctx.lineTo(27, -2);
        ctx.stroke();
    }

    renderSniper(ctx, weapon) {
        // 狙擊槍渲染
        ctx.fillStyle = '#1a1a1a';
        ctx.strokeStyle = '#0a0a0a';
        ctx.lineWidth = 1;
        ctx.fillRect(10, -3, 25, 6);
        ctx.strokeRect(10, -3, 25, 6);

        // 超長槍管
        ctx.fillRect(35, -1, 20, 2);

        // 瞄準鏡
        ctx.fillStyle = '#4a4a4a';
        ctx.fillRect(15, -6, 15, 3);
        ctx.strokeRect(15, -6, 15, 3);

        // 槍托
        ctx.fillStyle = '#654321';
        ctx.fillRect(5, -2, 8, 6);
        ctx.strokeRect(5, -2, 8, 6);

        ctx.strokeStyle = '#f4a460';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(6, 2);
        ctx.lineTo(8, -1);
        ctx.moveTo(30, 1);
        ctx.lineTo(32, -2);
        ctx.stroke();
    }

    renderShotgun(ctx, weapon) {
        // 霰彈槍渲染
        ctx.fillStyle = '#3a3a3a';
        ctx.strokeStyle = '#2a2a2a';
        ctx.lineWidth = 2;
        ctx.fillRect(10, -5, 18, 10);
        ctx.strokeRect(10, -5, 18, 10);

        // 寬槍管
        ctx.fillRect(28, -3, 12, 6);

        // 槍托
        ctx.fillStyle = '#654321';
        ctx.fillRect(5, -3, 8, 8);
        ctx.strokeRect(5, -3, 8, 8);

        ctx.strokeStyle = '#f4a460';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(6, 3);
        ctx.lineTo(8, -1);
        ctx.moveTo(22, 2);
        ctx.lineTo(24, -2);
        ctx.stroke();
    }

    render(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.angle);

        this.renderPlayerHero(ctx);

        ctx.restore();

        // 繪製健康狀態指示
        if (this.health < this.maxHealth * 0.3) {
            ctx.fillStyle = 'rgba(255, 0, 0, 0.3)';
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.radius + 5, 0, Math.PI * 2);
            ctx.fill();
        }
    }
}

// 敵人類
class Enemy {
    constructor(x, y, type = 'basic') {
        this.x = x;
        this.y = y;
        this.type = type;
        this.radius = 12;
        this.angle = 0;

        // 根據類型設置屬性
        this.setupByType(type);

        this.maxHealth = this.health;
        this.lastShotTime = 0;
    }

    setupByType(type) {
        switch(type) {
            case 'basic':
                this.health = 30;
                this.speed = 50;
                this.damage = 10;
                this.scoreValue = 10;
                this.expValue = 15;
                this.coinValue = 5;
                this.color = '#ff4444';
                this.shootInterval = 2000;
                break;
            case 'fast':
                this.health = 20;
                this.speed = 100;
                this.damage = 8;
                this.scoreValue = 15;
                this.expValue = 20;
                this.coinValue = 8;
                this.color = '#ff8844';
                this.shootInterval = 1500;
                break;
            case 'tank':
                this.health = 80;
                this.speed = 30;
                this.damage = 20;
                this.scoreValue = 30;
                this.expValue = 40;
                this.coinValue = 15;
                this.color = '#aa0000';
                this.shootInterval = 3000;
                break;
        }
    }

    update(deltaTime, player) {
        // AI移動邏輯
        const dx = player.x - this.x;
        const dy = player.y - this.y;
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance > 0) {
            this.angle = Math.atan2(dy, dx);

            // 移動向玩家
            if (distance > 100) {
                this.x += (dx / distance) * this.speed * deltaTime;
                this.y += (dy / distance) * this.speed * deltaTime;
            }

            // 射擊
            this.shoot(player);
        }
    }

    shoot(player) {
        const currentTime = performance.now();
        if (currentTime - this.lastShotTime >= this.shootInterval) {
            const bullet = new Bullet(
                this.x,
                this.y,
                this.angle,
                300,
                this.damage,
                'enemy'
            );

            game.bullets.push(bullet);
            this.lastShotTime = currentTime;
        }
    }

    takeDamage(damage) {
        this.health -= damage;
    }

    render(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.angle);

        switch(this.type) {
            case 'basic':
                this.renderSoldier(ctx);
                break;
            case 'fast':
                this.renderFastSoldier(ctx);
                break;
            case 'tank':
                this.renderTank(ctx);
                break;
            default:
                this.renderSoldier(ctx);
        }

        ctx.restore();

        // 繪製血條 (在原始坐標系統下)
        if (this.health < this.maxHealth) {
            const barWidth = 30;
            const barHeight = 4;
            const healthPercent = this.health / this.maxHealth;

            // 血條背景
            ctx.fillStyle = '#330000';
            ctx.fillRect(this.x - barWidth/2, this.y - this.radius - 10, barWidth, barHeight);

            // 血條
            ctx.fillStyle = healthPercent > 0.5 ? '#00ff00' : healthPercent > 0.25 ? '#ffaa00' : '#ff0000';
            ctx.fillRect(this.x - barWidth/2, this.y - this.radius - 10, barWidth * healthPercent, barHeight);

            // 血條邊框
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1;
            ctx.strokeRect(this.x - barWidth/2, this.y - this.radius - 10, barWidth, barHeight);
        }

        // 類型標識光環
        if (this.type === 'fast') {
            ctx.fillStyle = 'rgba(255, 136, 68, 0.3)';
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.radius + 5, 0, Math.PI * 2);
            ctx.fill();
        } else if (this.type === 'tank') {
            ctx.strokeStyle = '#aa0000';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.radius + 8, 0, Math.PI * 2);
            ctx.stroke();
        }
    }

    renderSoldier(ctx) {
        // 士兵身體 (橢圓形)
        ctx.fillStyle = '#4a4a4a';
        ctx.strokeStyle = '#2a2a2a';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(0, 2, 8, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // 士兵頭部
        ctx.fillStyle = '#f4a460';
        ctx.strokeStyle = '#2a2a2a';
        ctx.beginPath();
        ctx.arc(0, -8, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // 頭盔
        ctx.fillStyle = '#2d4a2d';
        ctx.strokeStyle = '#1a2a1a';
        ctx.beginPath();
        ctx.arc(0, -8, 7, Math.PI, 2 * Math.PI);
        ctx.fill();
        ctx.stroke();

        // 眼睛
        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.arc(-2, -8, 1, 0, Math.PI * 2);
        ctx.arc(2, -8, 1, 0, Math.PI * 2);
        ctx.fill();

        // 武器 (步槍)
        ctx.strokeStyle = '#8B4513';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(8, -2);
        ctx.lineTo(18, -2);
        ctx.stroke();

        // 武器握把
        ctx.strokeStyle = '#654321';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(8, -2);
        ctx.lineTo(6, 2);
        ctx.stroke();

        // 手臂
        ctx.strokeStyle = '#f4a460';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(6, 2);
        ctx.lineTo(8, -1);
        ctx.stroke();
    }

    renderFastSoldier(ctx) {
        // 快速士兵 - 更瘦小敏捷
        ctx.fillStyle = '#3a3a5a';
        ctx.strokeStyle = '#2a2a3a';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(0, 2, 6, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // 頭部
        ctx.fillStyle = '#f4a460';
        ctx.strokeStyle = '#2a2a2a';
        ctx.beginPath();
        ctx.arc(0, -7, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // 戰術帽
        ctx.fillStyle = '#1a1a3a';
        ctx.strokeStyle = '#0a0a2a';
        ctx.beginPath();
        ctx.arc(0, -7, 6, Math.PI, 2 * Math.PI);
        ctx.fill();
        ctx.stroke();

        // 眼睛
        ctx.fillStyle = '#ff6666';
        ctx.beginPath();
        ctx.arc(-2, -7, 1, 0, Math.PI * 2);
        ctx.arc(2, -7, 1, 0, Math.PI * 2);
        ctx.fill();

        // 雙手槍
        ctx.strokeStyle = '#444';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(7, -1);
        ctx.lineTo(12, -1);
        ctx.moveTo(7, 1);
        ctx.lineTo(12, 1);
        ctx.stroke();

        // 移動軌跡線 (表示速度)
        ctx.strokeStyle = 'rgba(255, 102, 102, 0.3)';
        ctx.lineWidth = 1;
        for(let i = 0; i < 3; i++) {
            ctx.beginPath();
            ctx.moveTo(-15 - i*3, -2 + i);
            ctx.lineTo(-10 - i*3, -2 + i);
            ctx.stroke();
        }
    }

    renderTank(ctx) {
        // 戰車履帶底座
        ctx.fillStyle = '#2a4a2a';
        ctx.strokeStyle = '#1a3a1a';
        ctx.lineWidth = 2;
        ctx.fillRect(-12, 6, 24, 6);
        ctx.strokeRect(-12, 6, 24, 6);

        // 履帶輪
        ctx.fillStyle = '#1a2a1a';
        for(let i = -10; i <= 10; i += 5) {
            ctx.beginPath();
            ctx.arc(i, 9, 2, 0, Math.PI * 2);
            ctx.fill();
        }

        // 戰車主體
        ctx.fillStyle = '#4a5a4a';
        ctx.strokeStyle = '#2a3a2a';
        ctx.lineWidth = 2;
        ctx.fillRect(-10, -2, 20, 8);
        ctx.strokeRect(-10, -2, 20, 8);

        // 炮塔
        ctx.fillStyle = '#5a6a5a';
        ctx.strokeStyle = '#3a4a3a';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(0, -2, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // 主炮
        ctx.fillStyle = '#2a2a2a';
        ctx.strokeStyle = '#1a1a1a';
        ctx.lineWidth = 1;
        ctx.fillRect(8, -4, 16, 4);
        ctx.strokeRect(8, -4, 16, 4);

        // 炮口
        ctx.fillStyle = '#000';
        ctx.fillRect(24, -3, 2, 2);

        // 裝甲細節
        ctx.strokeStyle = '#6a7a6a';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(-8, 0);
        ctx.lineTo(8, 0);
        ctx.moveTo(-6, 2);
        ctx.lineTo(6, 2);
        ctx.stroke();

        // 觀察孔
        ctx.fillStyle = '#000';
        ctx.fillRect(-2, -6, 4, 1);

        // 天線
        ctx.strokeStyle = '#ff6666';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(-6, -10);
        ctx.lineTo(-6, -15);
        ctx.stroke();
    }
}

// Boss類
class Boss {
    constructor(x, y, type = 'monster') {
        this.x = x;
        this.y = y;
        this.type = type;
        this.radius = 50; // Boss比普通敵人大很多
        this.angle = 0;

        // 根據類型設置屬性
        this.setupByType(type);

        this.maxHealth = this.health;
        this.lastShotTime = 0;
        this.lastSpecialAttackTime = 0;
        this.phase = 1;
        this.isActive = true;
    }

    setupByType(type) {
        switch(type) {
            case 'monster':
                this.health = 300;
                this.speed = 30;
                this.damage = 25;
                this.scoreValue = 500;
                this.expValue = 200;
                this.coinValue = 100;
                this.shootInterval = 1500;
                this.specialAttackInterval = 5000;
                this.name = "巨型怪物";
                break;
            case 'megatank':
                this.health = 500;
                this.speed = 20;
                this.damage = 35;
                this.scoreValue = 800;
                this.expValue = 300;
                this.coinValue = 150;
                this.shootInterval = 1000;
                this.specialAttackInterval = 4000;
                this.name = "超級戰車";
                break;
            case 'mech':
                this.health = 400;
                this.speed = 40;
                this.damage = 30;
                this.scoreValue = 650;
                this.expValue = 250;
                this.coinValue = 125;
                this.shootInterval = 800;
                this.specialAttackInterval = 3000;
                this.name = "機甲戰士";
                break;
        }
    }

    update(deltaTime, player) {
        if (!this.isActive) return;

        // AI移動邏輯
        const dx = player.x - this.x;
        const dy = player.y - this.y;
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance > 0) {
            this.angle = Math.atan2(dy, dx);

            // Boss移動較慢且保持距離
            if (distance > 150) {
                this.x += (dx / distance) * this.speed * deltaTime;
                this.y += (dy / distance) * this.speed * deltaTime;
            } else if (distance < 100) {
                // 太近時後退
                this.x -= (dx / distance) * this.speed * deltaTime * 0.5;
                this.y -= (dy / distance) * this.speed * deltaTime * 0.5;
            }

            // 普通攻擊
            this.shoot(player);

            // 特殊攻擊
            this.specialAttack(player);
        }

        // 根據血量改變階段
        const healthPercent = this.health / this.maxHealth;
        if (healthPercent < 0.5 && this.phase === 1) {
            this.phase = 2;
            this.shootInterval *= 0.7; // 攻擊更快
        }
        if (healthPercent < 0.25 && this.phase === 2) {
            this.phase = 3;
            this.shootInterval *= 0.7; // 更加狂暴
        }
    }

    shoot(player) {
        const currentTime = performance.now();
        if (currentTime - this.lastShotTime >= this.shootInterval) {
            // Boss可以發射多發子彈
            const bulletCount = this.phase;
            for (let i = 0; i < bulletCount; i++) {
                const spreadAngle = this.angle + (i - bulletCount/2) * 0.3;
                const bullet = new Bullet(
                    this.x,
                    this.y,
                    spreadAngle,
                    250,
                    this.damage,
                    'enemy'
                );
                game.bullets.push(bullet);
            }
            this.lastShotTime = currentTime;
        }
    }

    specialAttack(player) {
        const currentTime = performance.now();
        if (currentTime - this.lastSpecialAttackTime >= this.specialAttackInterval) {
            switch(this.type) {
                case 'monster':
                    this.monsterRoar();
                    break;
                case 'megatank':
                    this.tankBarrage();
                    break;
                case 'mech':
                    this.mechMissiles();
                    break;
            }
            this.lastSpecialAttackTime = currentTime;
        }
    }

    monsterRoar() {
        // 圓形彈幕攻擊
        for (let i = 0; i < 8; i++) {
            const angle = (Math.PI * 2 / 8) * i;
            const bullet = new Bullet(
                this.x,
                this.y,
                angle,
                200,
                this.damage * 0.8,
                'enemy'
            );
            game.bullets.push(bullet);
        }
    }

    tankBarrage() {
        // 前方範圍攻擊
        for (let i = 0; i < 5; i++) {
            const spreadAngle = this.angle + (i - 2) * 0.4;
            const bullet = new Bullet(
                this.x,
                this.y,
                spreadAngle,
                300,
                this.damage * 1.2,
                'enemy'
            );
            game.bullets.push(bullet);
        }
    }

    mechMissiles() {
        // 追蹤導彈
        for (let i = 0; i < 3; i++) {
            setTimeout(() => {
                const dx = game.player.x - this.x;
                const dy = game.player.y - this.y;
                const angle = Math.atan2(dy, dx);
                const bullet = new Bullet(
                    this.x,
                    this.y,
                    angle,
                    400,
                    this.damage,
                    'enemy'
                );
                game.bullets.push(bullet);
            }, i * 200);
        }
    }

    takeDamage(damage) {
        this.health -= damage;
        if (this.health <= 0) {
            this.health = 0;
            this.isActive = false;
        }
    }

    render(ctx) {
        if (!this.isActive) return;

        // 保存畫布狀態
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.angle);

        // 根據類型渲染不同的Boss
        switch(this.type) {
            case 'monster':
                this.renderMonster(ctx);
                break;
            case 'megatank':
                this.renderMegaTank(ctx);
                break;
            case 'mech':
                this.renderMech(ctx);
                break;
        }

        ctx.restore();

        // 繪製Boss血條 (更大更顯眼)
        if (this.health < this.maxHealth) {
            const barWidth = 80;
            const barHeight = 8;
            const healthPercent = this.health / this.maxHealth;

            // 血條背景
            ctx.fillStyle = '#660000';
            ctx.fillRect(this.x - barWidth/2, this.y - this.radius - 20, barWidth, barHeight);

            // 血條
            ctx.fillStyle = healthPercent > 0.6 ? '#ff4444' : healthPercent > 0.3 ? '#ff8800' : '#ff0000';
            ctx.fillRect(this.x - barWidth/2, this.y - this.radius - 20, barWidth * healthPercent, barHeight);

            // 血條邊框
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2;
            ctx.strokeRect(this.x - barWidth/2, this.y - this.radius - 20, barWidth, barHeight);

            // Boss名稱
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 12px Arial';
            ctx.textAlign = 'center';
            ctx.fillText(this.name, this.x, this.y - this.radius - 25);
        }

        // Boss光環效果
        ctx.strokeStyle = `hsl(${Date.now() * 0.1 % 360}, 70%, 50%)`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius + 10 + Math.sin(Date.now() * 0.005) * 5, 0, Math.PI * 2);
        ctx.stroke();
    }

    renderMonster(ctx) {
        // 巨型怪物 - 多眼觸手怪

        // 主體
        ctx.fillStyle = '#2d4a2d';
        ctx.strokeStyle = '#1a2a1a';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, this.radius * 0.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // 觸手
        for (let i = 0; i < 6; i++) {
            const tentacleAngle = (Math.PI * 2 / 6) * i + Date.now() * 0.001;
            const tentacleLength = this.radius * 1.5;

            ctx.strokeStyle = '#4a6a4a';
            ctx.lineWidth = 8;
            ctx.beginPath();
            ctx.moveTo(0, 0);

            for (let j = 1; j <= 3; j++) {
                const x = Math.cos(tentacleAngle) * (tentacleLength / 3) * j + Math.sin(Date.now() * 0.01 + i) * 10;
                const y = Math.sin(tentacleAngle) * (tentacleLength / 3) * j + Math.cos(Date.now() * 0.01 + i) * 10;
                ctx.lineTo(x, y);
            }
            ctx.stroke();
        }

        // 多個眼睛
        ctx.fillStyle = '#ff4444';
        for (let i = 0; i < 4; i++) {
            const eyeAngle = (Math.PI * 2 / 4) * i;
            const eyeRadius = this.radius * 0.4;
            const eyeX = Math.cos(eyeAngle) * eyeRadius;
            const eyeY = Math.sin(eyeAngle) * eyeRadius;

            ctx.beginPath();
            ctx.arc(eyeX, eyeY, 8, 0, Math.PI * 2);
            ctx.fill();

            // 眼球
            ctx.fillStyle = '#000';
            ctx.beginPath();
            ctx.arc(eyeX, eyeY, 4, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ff4444';
        }
    }

    renderMegaTank(ctx) {
        // 超級戰車

        // 履帶底座
        ctx.fillStyle = '#2a4a2a';
        ctx.strokeStyle = '#1a3a1a';
        ctx.lineWidth = 3;
        ctx.fillRect(-this.radius * 0.8, this.radius * 0.3, this.radius * 1.6, this.radius * 0.4);
        ctx.strokeRect(-this.radius * 0.8, this.radius * 0.3, this.radius * 1.6, this.radius * 0.4);

        // 履帶輪
        ctx.fillStyle = '#1a2a1a';
        for (let i = -this.radius * 0.6; i <= this.radius * 0.6; i += 15) {
            ctx.beginPath();
            ctx.arc(i, this.radius * 0.5, 5, 0, Math.PI * 2);
            ctx.fill();
        }

        // 主體裝甲
        ctx.fillStyle = '#4a5a4a';
        ctx.strokeStyle = '#2a3a2a';
        ctx.lineWidth = 3;
        ctx.fillRect(-this.radius * 0.6, -this.radius * 0.2, this.radius * 1.2, this.radius * 0.5);
        ctx.strokeRect(-this.radius * 0.6, -this.radius * 0.2, this.radius * 1.2, this.radius * 0.5);

        // 主炮塔
        ctx.fillStyle = '#5a6a5a';
        ctx.strokeStyle = '#3a4a3a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, -this.radius * 0.1, this.radius * 0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // 雙主炮
        ctx.fillStyle = '#2a2a2a';
        ctx.fillRect(this.radius * 0.4, -this.radius * 0.2, this.radius * 0.8, this.radius * 0.1);
        ctx.fillRect(this.radius * 0.4, 0, this.radius * 0.8, this.radius * 0.1);

        // 副炮
        for (let i = 0; i < 4; i++) {
            const gunAngle = (Math.PI * 2 / 4) * i;
            const gunX = Math.cos(gunAngle) * this.radius * 0.6;
            const gunY = Math.sin(gunAngle) * this.radius * 0.6;

            ctx.fillStyle = '#444';
            ctx.fillRect(gunX - 3, gunY - 3, 6, 15);
        }
    }

    renderMech(ctx) {
        // 機甲戰士

        // 主體軀幹
        ctx.fillStyle = '#4a4a6a';
        ctx.strokeStyle = '#2a2a4a';
        ctx.lineWidth = 3;
        ctx.fillRect(-this.radius * 0.4, -this.radius * 0.6, this.radius * 0.8, this.radius * 1.2);
        ctx.strokeRect(-this.radius * 0.4, -this.radius * 0.6, this.radius * 0.8, this.radius * 1.2);

        // 頭部
        ctx.fillStyle = '#5a5a7a';
        ctx.strokeStyle = '#3a3a5a';
        ctx.lineWidth = 2;
        ctx.fillRect(-this.radius * 0.25, -this.radius * 0.9, this.radius * 0.5, this.radius * 0.3);
        ctx.strokeRect(-this.radius * 0.25, -this.radius * 0.9, this.radius * 0.5, this.radius * 0.3);

        // 眼部感應器
        ctx.fillStyle = '#ff4444';
        ctx.fillRect(-this.radius * 0.15, -this.radius * 0.8, this.radius * 0.1, this.radius * 0.05);
        ctx.fillRect(this.radius * 0.05, -this.radius * 0.8, this.radius * 0.1, this.radius * 0.05);

        // 手臂武器系統
        // 左臂
        ctx.fillStyle = '#4a4a6a';
        ctx.fillRect(-this.radius * 0.7, -this.radius * 0.4, this.radius * 0.2, this.radius * 0.6);
        // 右臂
        ctx.fillRect(this.radius * 0.5, -this.radius * 0.4, this.radius * 0.2, this.radius * 0.6);

        // 武器
        ctx.fillStyle = '#666';
        ctx.fillRect(-this.radius * 0.9, -this.radius * 0.3, this.radius * 0.4, this.radius * 0.1);
        ctx.fillRect(this.radius * 0.5, -this.radius * 0.3, this.radius * 0.4, this.radius * 0.1);

        // 推進器
        ctx.fillStyle = '#ff6600';
        ctx.beginPath();
        ctx.arc(-this.radius * 0.3, this.radius * 0.4, this.radius * 0.1, 0, Math.PI * 2);
        ctx.arc(this.radius * 0.3, this.radius * 0.4, this.radius * 0.1, 0, Math.PI * 2);
        ctx.fill();

        // 裝甲細節
        ctx.strokeStyle = '#6a6a8a';
        ctx.lineWidth = 1;
        for (let i = 0; i < 5; i++) {
            ctx.beginPath();
            ctx.moveTo(-this.radius * 0.3, -this.radius * 0.5 + i * this.radius * 0.2);
            ctx.lineTo(this.radius * 0.3, -this.radius * 0.5 + i * this.radius * 0.2);
            ctx.stroke();
        }
    }
}

// 子彈類
class Bullet {
    constructor(x, y, angle, speed, damage, owner) {
        this.x = x;
        this.y = y;
        this.angle = angle;
        this.speed = speed;
        this.damage = damage;
        this.owner = owner;
        this.radius = 3;

        this.vx = Math.cos(angle) * speed;
        this.vy = Math.sin(angle) * speed;
    }

    update(deltaTime) {
        this.x += this.vx * deltaTime;
        this.y += this.vy * deltaTime;
    }

    render(ctx) {
        ctx.fillStyle = this.owner === 'player' ? '#ffff00' : '#ff0000';
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fill();
    }
}

// 粒子類
class Particle {
    constructor(x, y, type) {
        this.x = x;
        this.y = y;
        this.type = type;
        this.life = 1;
        this.maxLife = 1;

        const angle = Math.random() * Math.PI * 2;
        const speed = 50 + Math.random() * 100;

        this.vx = Math.cos(angle) * speed;
        this.vy = Math.sin(angle) * speed;

        if (type === 'hit') {
            this.color = '#ffff00';
            this.size = 2;
        } else if (type === 'death') {
            this.color = '#ff0000';
            this.size = 3;
        } else if (type === 'boss_death') {
            this.color = '#ff8800';
            this.size = 6;
            this.life = 2; // Boss爆炸效果持續更久
            this.maxLife = 2;
        }
    }

    update(deltaTime) {
        this.x += this.vx * deltaTime;
        this.y += this.vy * deltaTime;
        this.life -= deltaTime;

        // 重力效果
        this.vy += 200 * deltaTime;
    }

    render(ctx) {
        const alpha = this.life / this.maxLife;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = this.color;
        ctx.fillRect(this.x - this.size/2, this.y - this.size/2, this.size, this.size);
        ctx.globalAlpha = 1;
    }
}

// 武器系統
class WeaponSystem {
    constructor() {
        this.weaponData = {
            'revolver': {
                name: '左輪手槍',
                damage: 25,
                fireRate: 667, // ms
                maxAmmo: 6,
                bulletSpeed: 400,
                price: 0,
                unlockLevel: 1,
                unlockStage: 1
            },
            'desert_eagle': {
                name: '沙漠之鷹',
                damage: 45,
                fireRate: 1000,
                maxAmmo: 7,
                bulletSpeed: 450,
                price: 500,
                unlockLevel: 1,
                unlockStage: 1
            },
            'glock': {
                name: '格洛克17',
                damage: 30,
                fireRate: 500,
                maxAmmo: 17,
                bulletSpeed: 380,
                price: 800,
                unlockLevel: 1,
                unlockStage: 1
            },
            'ak47': {
                name: 'AK-47',
                damage: 35,
                fireRate: 250,
                maxAmmo: 30,
                bulletSpeed: 500,
                price: 1500,
                unlockLevel: 1,
                unlockStage: 1
            },
            'm4a1': {
                name: 'M4A1',
                damage: 40,
                fireRate: 200,
                maxAmmo: 30,
                bulletSpeed: 550,
                price: 2200,
                unlockLevel: 1,
                unlockStage: 1
            },
            'remington870': {
                name: '雷明登870',
                damage: 60,
                fireRate: 1250,
                maxAmmo: 8,
                bulletSpeed: 350,
                price: 1200,
                unlockLevel: 1,
                unlockStage: 1
            },
            'awp': {
                name: 'AWP狙擊槍',
                damage: 120,
                fireRate: 2000,
                maxAmmo: 10,
                bulletSpeed: 600,
                price: 2500,
                unlockLevel: 1,
                unlockStage: 1
            },
            'rpg': {
                name: 'RPG-7火箭筒',
                damage: 150,
                fireRate: 2500,
                maxAmmo: 1,
                bulletSpeed: 400,
                price: 4000,
                unlockLevel: 1,
                unlockStage: 1
            }
        };
    }

    createWeapon(type) {
        const data = this.weaponData[type];
        return {
            ...data,
            currentAmmo: data.maxAmmo
        };
    }

    getAvailableWeapons(playerLevel, currentStage) {
        console.log(`檢查可用武器: 玩家等級=${playerLevel}, 當前關卡=${currentStage}`);

        const available = Object.entries(this.weaponData).filter(([key, weapon]) => {
            const levelOK = playerLevel >= weapon.unlockLevel;
            const stageOK = currentStage >= weapon.unlockStage;
            console.log(`武器 ${weapon.name}: 等級需求=${weapon.unlockLevel}/${levelOK}, 關卡需求=${weapon.unlockStage}/${stageOK}`);
            return levelOK && stageOK;
        });

        console.log("符合條件的武器:", available.map(([k, w]) => w.name));
        return available;
    }
}

// 關卡系統
class LevelSystem {
    constructor() {
        this.currentLevel = 1;
        this.enemiesPerLevel = 5;
        this.enemiesSpawned = 0;
        this.enemiesKilled = 0;
        this.spawnTimer = 0;
        this.spawnInterval = 2;
    }

    startLevel(level) {
        this.currentLevel = level;
        this.enemiesSpawned = 0;
        this.enemiesKilled = 0;
        this.spawnTimer = 0;
        this.bossSpawned = false;

        game.enemies = [];
        game.bosses = [];
        game.bullets = [];

        if (this.isBossLevel()) {
            // Boss關卡
            this.showBossWarning();

            // 2秒後生成Boss
            setTimeout(() => {
                this.spawnBoss();
            }, 2000);
        } else {
            // 普通關卡
            this.enemiesPerLevel = 3 + level * 2; // 每關敵人數量遞增

            // 立即生成第一波敵人
            this.spawnEnemy();
            this.spawnEnemy();
        }
    }

    spawnEnemies(deltaTime) {
        // Boss關卡不生成普通敵人
        if (this.isBossLevel()) return;

        if (this.enemiesSpawned >= this.enemiesPerLevel) return;

        this.spawnTimer += deltaTime;
        if (this.spawnTimer >= this.spawnInterval) {
            this.spawnEnemy();
            this.spawnTimer = 0;
        }
    }

    spawnEnemy() {
        if (this.enemiesSpawned >= this.enemiesPerLevel) return;

        // 隨機選擇生成位置（邊緣）
        let x, y;
        const side = Math.floor(Math.random() * 4);

        switch(side) {
            case 0: // 上
                x = Math.random() * 800;
                y = -20;
                break;
            case 1: // 下
                x = Math.random() * 800;
                y = 620;
                break;
            case 2: // 左
                x = -20;
                y = Math.random() * 600;
                break;
            case 3: // 右
                x = 820;
                y = Math.random() * 600;
                break;
        }

        // 根據關卡選擇敵人類型
        let enemyType = 'basic';
        if (this.currentLevel > 5) {
            const types = ['basic', 'fast'];
            enemyType = types[Math.floor(Math.random() * types.length)];
        }
        if (this.currentLevel > 10) {
            const types = ['basic', 'fast', 'tank'];
            enemyType = types[Math.floor(Math.random() * types.length)];
        }

        const enemy = new Enemy(x, y, enemyType);

        // 根據關卡調整敵人屬性
        const levelMultiplier = 1 + (this.currentLevel - 1) * 0.1;
        enemy.health *= levelMultiplier;
        enemy.maxHealth = enemy.health;
        enemy.speed *= (1 + (this.currentLevel - 1) * 0.05);

        game.enemies.push(enemy);
        this.enemiesSpawned++;

    }

    spawnBoss() {
        // 在畫面中央生成Boss
        const x = game.canvas.width / 2;
        const y = game.canvas.height / 2;

        // 根據關卡選擇Boss類型
        let bossType = 'monster';
        if (this.currentLevel === 6) bossType = 'megatank';
        else if (this.currentLevel === 9) bossType = 'mech';
        else if (this.currentLevel >= 12) {
            const types = ['monster', 'megatank', 'mech'];
            bossType = types[Math.floor(Math.random() * types.length)];
        }

        const boss = new Boss(x, y, bossType);

        // 根據關卡調整Boss屬性
        const levelMultiplier = 1 + (this.currentLevel / 3 - 1) * 0.3;
        boss.health *= levelMultiplier;
        boss.maxHealth = boss.health;
        boss.damage *= (1 + (this.currentLevel / 3 - 1) * 0.2);

        game.bosses.push(boss);
        this.bossSpawned = true;
    }

    showBossWarning() {
        // 顯示Boss警告
        const warningMessage = document.createElement('div');
        warningMessage.textContent = '⚠️ 警告：Boss即將出現！';
        warningMessage.style.cssText = `
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            color: #ff4444;
            font-size: 36px;
            font-weight: bold;
            text-shadow: 0 0 20px rgba(255, 68, 68, 0.8);
            pointer-events: none;
            z-index: 1000;
            animation: bossWarning 2s forwards;
        `;

        document.body.appendChild(warningMessage);
        setTimeout(() => warningMessage.remove(), 2000);
    }

    checkLevelComplete() {
        // Boss關卡檢查
        if (this.isBossLevel()) {
            if (game.bosses.length === 0 && this.bossSpawned) {
                this.completeLevel();
            }
        } else {
            // 普通關卡檢查
            if (this.enemiesSpawned >= this.enemiesPerLevel && game.enemies.length === 0) {
                this.completeLevel();
            }
        }
    }

    isBossLevel() {
        return this.currentLevel % 3 === 0; // 每3關一個Boss
    }

    completeLevel() {
        // 關卡完成獎勵
        const coinReward = 50 + this.currentLevel * 10;
        const expReward = 100 + this.currentLevel * 20;

        game.player.addCoins(coinReward);
        game.player.addExperience(expReward);

        // 進入下一關
        if (this.currentLevel < 30) {
            this.currentLevel++;
            setTimeout(() => {
                this.startLevel(this.currentLevel);
            }, 2000);
        } else {
            // 遊戲勝利
            this.gameComplete();
        }
    }

    gameComplete() {
        alert('恭喜！你完成了所有30關！');
        game.showMainMenu();
    }
}

// 商店系統
class ShopSystem {
    constructor() {
        console.log("ShopSystem 構造函數被調用");
        // 確保在構造時就有武器數據可用
        this.ensureWeaponDataLoaded();
    }

    ensureWeaponDataLoaded() {
        // 如果game尚未初始化，添加監聽器
        if (!game || !game.weaponSystem) {
            console.log("等待遊戲系統初始化...");
            setTimeout(() => this.ensureWeaponDataLoaded(), 100);
            return;
        }
        console.log("武器系統已載入，武器數量:", Object.keys(game.weaponSystem.weaponData).length);
    }

    updateShopDisplay() {
        console.log("=== 開始更新商店顯示 ===");
        const weaponList = document.getElementById('weaponList');
        if (!weaponList) {
            console.error("找不到weaponList元素");
            return;
        }

        console.log("找到weaponList元素");

        // 更新玩家金幣顯示
        const shopCoins = document.getElementById('shopCoins');
        if (shopCoins && game && game.player) {
            shopCoins.textContent = game.player.coins;
            console.log("更新金幣顯示:", game.player.coins);
        } else {
            console.log("使用預設金幣顯示");
            if (shopCoins) shopCoins.textContent = "5000";
        }

        // 使用完整的武器數據
        const weaponData = {
            'revolver': {
                name: '左輪手槍',
                damage: 25,
                fireRate: 667,
                maxAmmo: 6,
                price: 0,
                type: 'pistol',
                icon: `<svg class="weapon-svg" viewBox="0 0 100 60" fill="none">
                    <g fill="#c0c0c0">
                        <rect x="15" y="22" width="45" height="16" rx="2"/>
                        <rect x="55" y="26" width="25" height="8" rx="4"/>
                        <path d="M25 38 Q20 45 25 50 Q30 45 25 38"/>
                        <rect x="10" y="35" width="12" height="20" rx="6"/>
                        <circle cx="35" cy="30" r="8" fill="#808080"/>
                        <circle cx="35" cy="30" r="6" fill="#404040"/>
                    </g>
                    <circle cx="77" cy="30" r="2" fill="#ff4444"/>
                </svg>`
            },
            'desert_eagle': {
                name: '沙漠之鷹',
                damage: 45,
                fireRate: 1000,
                maxAmmo: 7,
                price: 500,
                type: 'pistol',
                icon: `<svg class="weapon-svg" viewBox="0 0 100 60" fill="none">
                    <g fill="#b8860b">
                        <rect x="12" y="20" width="55" height="20" rx="3"/>
                        <rect x="62" y="24" width="22" height="12" rx="6"/>
                        <path d="M25 40 Q20 47 25 52 Q30 47 25 40"/>
                        <rect x="8" y="37" width="16" height="18" rx="8"/>
                        <rect x="58" y="18" width="2" height="6" fill="#ffaa00"/>
                    </g>
                    <rect x="18" y="25" width="40" height="6" fill="#daa520"/>
                    <circle cx="80" cy="30" r="2" fill="#ff4444"/>
                </svg>`
            },
            'glock': {
                name: '格洛克17',
                damage: 30,
                fireRate: 500,
                maxAmmo: 17,
                price: 800,
                type: 'pistol',
                icon: `<svg class="weapon-svg" viewBox="0 0 100 60" fill="none">
                    <g fill="#404040">
                        <rect x="15" y="20" width="50" height="20" rx="3"/>
                        <rect x="60" y="24" width="20" height="12" rx="6"/>
                        <path d="M25 40 Q20 47 25 52 Q30 47 25 40"/>
                        <rect x="10" y="37" width="14" height="18" rx="7"/>
                        <rect x="58" y="18" width="2" height="6" fill="#ffaa00"/>
                    </g>
                    <rect x="20" y="25" width="35" height="5" fill="#606060"/>
                    <circle cx="77" cy="30" r="2" fill="#ff4444"/>
                </svg>`
            },
            'ak47': {
                name: 'AK-47',
                damage: 35,
                fireRate: 250,
                maxAmmo: 30,
                price: 1500,
                type: 'rifle',
                icon: `<svg class="weapon-svg" viewBox="0 0 100 60" fill="none">
                    <g fill="#654321">
                        <rect x="5" y="25" width="20" height="15" rx="7"/>
                        <rect x="20" y="22" width="45" height="16" rx="2"/>
                        <rect x="60" y="25" width="30" height="10" rx="5"/>
                        <path d="M30 38 Q25 45 30 50 Q35 45 30 38"/>
                        <rect x="25" y="35" width="12" height="20" rx="6"/>
                        <path d="M35 40 Q40 42 43 40 L45 45 Q40 47 35 45"/>
                        <rect x="35" y="38" width="8" height="15" rx="2" fill="#2f1b14"/>
                    </g>
                    <rect x="25" y="27" width="35" height="3" fill="#8b5a2b"/>
                    <circle cx="87" cy="30" r="2" fill="#ff4444"/>
                </svg>`
            },
            'm4a1': {
                name: 'M4A1',
                damage: 40,
                fireRate: 200,
                maxAmmo: 30,
                price: 2200,
                type: 'rifle',
                icon: `<svg class="weapon-svg" viewBox="0 0 100 60" fill="none">
                    <g fill="#2d4a2d">
                        <rect x="5" y="25" width="20" height="15" rx="7"/>
                        <rect x="20" y="22" width="45" height="16" rx="2"/>
                        <rect x="60" y="25" width="30" height="10" rx="5"/>
                        <path d="M30 38 Q25 45 30 50 Q35 45 30 38"/>
                        <rect x="25" y="35" width="12" height="20" rx="6"/>
                        <rect x="35" y="38" width="8" height="15" rx="2" fill="#1a1a1a"/>
                        <rect x="55" y="20" width="8" height="4" rx="2" fill="#4a6b4a"/>
                    </g>
                    <rect x="25" y="27" width="35" height="3" fill="#4a6b4a"/>
                    <circle cx="87" cy="30" r="2" fill="#ff4444"/>
                </svg>`
            },
            'awp': {
                name: 'AWP狙擊槍',
                damage: 120,
                fireRate: 2000,
                maxAmmo: 10,
                price: 2500,
                type: 'sniper',
                icon: `<svg class="weapon-svg" viewBox="0 0 100 60" fill="none">
                    <g fill="#1a1a2e">
                        <rect x="2" y="25" width="25" height="15" rx="7"/>
                        <rect x="22" y="24" width="50" height="12" rx="2"/>
                        <rect x="65" y="26" width="32" height="8" rx="4"/>
                        <path d="M32 36 Q27 43 32 48 Q37 43 32 36"/>
                        <rect x="27" y="33" width="12" height="18" rx="6"/>
                        <ellipse cx="45" cy="20" rx="12" ry="4" fill="#333"/>
                        <path d="M60 36 L55 50 M65 36 L70 50" stroke="#666" stroke-width="2"/>
                    </g>
                    <rect x="27" y="28" width="38" height="2" fill="#2a2a4a"/>
                    <circle cx="93" cy="30" r="2" fill="#ff4444"/>
                </svg>`
            }
        };

        weaponList.innerHTML = '';
        const allWeapons = Object.entries(weaponData);
        console.log("準備顯示武器:", allWeapons.length, "個");

        // 強制顯示武器
        let playerCoins = 5000; // 預設值
        let ownedWeapons = ['revolver']; // 預設擁有左輪

        if (game && game.player) {
            playerCoins = game.player.coins;
            ownedWeapons = game.player.weapons.filter(w => w).map(w => {
                // 根據武器名稱找到對應的key
                for (let [key, data] of Object.entries(weaponData)) {
                    if (data.name === w.name) return key;
                }
                return null;
            }).filter(k => k);
        }

        allWeapons.forEach(([key, weapon]) => {
            const weaponItem = document.createElement('div');
            weaponItem.className = 'weapon-item';

            const canAfford = playerCoins >= weapon.price;
            const alreadyOwned = ownedWeapons.includes(key);

            console.log(`武器 ${weapon.name}: 價格=${weapon.price}, 可負擔=${canAfford}, 已擁有=${alreadyOwned}`);

            weaponItem.innerHTML = `
                <div class="weapon-icon ${weapon.type || 'pistol'}">${weapon.icon}</div>
                <div class="weapon-info">
                    <div class="weapon-name">${weapon.name}</div>
                    <div class="weapon-stats">
                        💥 傷害: ${weapon.damage} | 📦 彈匣: ${weapon.maxAmmo} | ⚡ 射速: ${(60000/weapon.fireRate).toFixed(1)}/分
                    </div>
                </div>
                <div class="weapon-price-section">
                    <div class="weapon-price">💰 ${weapon.price} 金幣</div>
                    <button class="buy-button ${!canAfford ? 'insufficient' : ''} ${alreadyOwned ? 'owned' : ''}"
                            ${!canAfford || alreadyOwned ? 'disabled' : ''}>
                        ${alreadyOwned ? '✅ 已擁有' : (canAfford ? '🛒 購買' : '💸 金幣不足')}
                    </button>
                </div>
            `;

            const buyButton = weaponItem.querySelector('.buy-button');
            if (canAfford && !alreadyOwned && buyButton) {
                buyButton.addEventListener('click', () => {
                    console.log("購買武器:", key);
                    this.buyWeapon(key);
                });
            }

            weaponList.appendChild(weaponItem);
        });

        console.log("商店顯示完成，武器數量:", allWeapons.length);

        // 添加一個測試消息確保函數執行完成
        const testDiv = document.createElement('div');
        testDiv.style.cssText = 'text-align: center; color: #888; font-size: 12px; margin-top: 10px;';
        testDiv.textContent = `✅ 商店已載入 ${allWeapons.length} 種武器`;
        weaponList.appendChild(testDiv);
    }

    getWeaponIcon(weaponKey) {
        const icons = {
            'revolver': '🔫',
            'desert_eagle': '🔫',
            'glock': '🔫',
            'ak47': '💀',
            'm4a1': '🎯',
            'remington870': '💥',
            'awp': '🎯',
            'rpg': '🚀'
        };
        return icons[weaponKey] || '⚔️';
    }

    buyWeapon(weaponKey) {
        console.log(`=== 嘗試購買武器: ${weaponKey} ===`);

        // 使用固定的武器數據
        const weaponData = {
            'revolver': { name: '左輪手槍', damage: 25, fireRate: 667, maxAmmo: 6, price: 0 },
            'desert_eagle': { name: '沙漠之鷹', damage: 45, fireRate: 1000, maxAmmo: 7, price: 500 },
            'glock': { name: '格洛克17', damage: 30, fireRate: 500, maxAmmo: 17, price: 800 },
            'ak47': { name: 'AK-47', damage: 35, fireRate: 250, maxAmmo: 30, price: 1500 },
            'm4a1': { name: 'M4A1', damage: 40, fireRate: 200, maxAmmo: 30, price: 2200 },
            'awp': { name: 'AWP狙擊槍', damage: 120, fireRate: 2000, maxAmmo: 10, price: 2500 }
        };

        const weapon = weaponData[weaponKey];
        if (!weapon) {
            console.error("找不到武器數據:", weaponKey);
            alert("找不到武器數據！");
            return;
        }

        // 檢查是否有遊戲和玩家
        if (!game || !game.player) {
            console.error("遊戲或玩家不存在");
            alert("遊戲系統錯誤！");
            return;
        }

        console.log(`武器資訊: ${weapon.name}, 價格: ${weapon.price}, 玩家金幣: ${game.player.coins}`);

        if (game.player.coins >= weapon.price) {
            game.player.coins -= weapon.price;
            console.log(`購買成功! 剩餘金幣: ${game.player.coins}`);

            // 創建武器物件
            const newWeapon = {
                ...weapon,
                currentAmmo: weapon.maxAmmo,
                bulletSpeed: weapon.bulletSpeed || 400
            };

            // 找到空的武器槽或替換第二個槽
            if (!game.player.weapons[1]) {
                game.player.weapons[1] = newWeapon;
                console.log(`武器 ${weapon.name} 添加到第二個槽`);
            } else if (weaponKey !== 'revolver') {
                game.player.weapons[1] = newWeapon;
                console.log(`武器 ${weapon.name} 替換了第二個槽`);
            }

            // 自動切換到新購買的武器
            if (weaponKey !== 'revolver') {
                game.player.currentWeaponIndex = 1;
                console.log(`自動切換到新武器: ${weapon.name}`);
            }

            // 創建更詳細的購買成功提示
            const message = `🎉 成功購買 ${weapon.name}！\n\n💰 剩餘金幣: ${game.player.coins}\n🔫 武器已自動裝備並切換\n\n⌨️ 切換武器方式：\n• 按數字鍵 "1" 或 "2"\n• 點擊左下角武器槽\n• 查看左下角武器槽狀態`;

            alert(message);

            // 立即更新顯示
            this.updateShopDisplay();

            // 安全地更新UI
            if (game.uiSystem) {
                try {
                    game.uiSystem.update();
                } catch (error) {
                    console.warn("購買後UI更新錯誤:", error.message);
                }
            }
        } else {
            console.log("金幣不足，無法購買");
            alert(`金幣不足！需要 ${weapon.price} 金幣，目前只有 ${game.player.coins} 金幣。`);
        }
    }
}

// UI系統
class UISystem {
    update() {
        const player = game.player;
        if (!player) return;

        // 安全地更新元素
        this.safeUpdateElement('playerLevel', player.level);
        this.safeUpdateElement('playerHealth', player.health);
        this.safeUpdateElement('playerExp', player.experience);
        this.safeUpdateElement('playerExpMax', player.experienceToNext);
        this.safeUpdateElement('playerCoins', player.coins);

        // 更新血量條
        const healthFill = document.getElementById('healthFill');
        if (healthFill) {
            const healthPercent = (player.health / player.maxHealth) * 100;
            healthFill.style.width = healthPercent + '%';
        }

        // 更新經驗值條
        const expFill = document.getElementById('expFill');
        if (expFill) {
            const expPercent = (player.experience / player.experienceToNext) * 100;
            expFill.style.width = expPercent + '%';
        }

        // 更新武器資訊
        if (player.currentWeapon) {
            this.safeUpdateElement('currentWeapon', player.currentWeapon.name);
            this.safeUpdateElement('currentAmmo', player.currentWeapon.currentAmmo);
            this.safeUpdateElement('maxAmmo', player.currentWeapon.maxAmmo);
            this.safeUpdateElement('maxAmmoDisplay', player.currentWeapon.maxAmmo);
            this.safeUpdateElement('weaponDamage', player.currentWeapon.damage);
            this.safeUpdateElement('weaponFireRate', Math.round(60000/player.currentWeapon.fireRate));

            // 計算精度等級
            let accuracy = "中";
            if (player.currentWeapon.fireRate > 800) accuracy = "高";
            else if (player.currentWeapon.fireRate < 300) accuracy = "低";
            this.safeUpdateElement('weaponAccuracy', accuracy);

            // 更新武器圖示
            this.updateWeaponIcon(player.currentWeapon);
        }

        // 更新遊戲資訊
        this.safeUpdateElement('currentLevel', game.currentLevel);
        this.safeUpdateElement('enemiesLeft', game.enemies ? game.enemies.length : 0);
        this.safeUpdateElement('playerScore', game.score);

        // 更新武器槽顯示
        this.updateWeaponSlots(player);
    }

    safeUpdateElement(id, value) {
        const element = document.getElementById(id);
        if (element) {
            element.textContent = value;
        } else {
            console.warn(`UI元素不存在: ${id}`);
        }
    }

    updateWeaponIcon(weapon) {
        const iconDisplay = document.getElementById('weaponIconDisplay');
        if (!iconDisplay) return;

        // 建立武器名稱到圖示的映射
        const weaponIconMap = {
            '左輪手槍': {
                type: 'pistol',
                icon: `<svg class="weapon-icon-svg" viewBox="0 0 100 60" fill="none">
                    <g fill="#c0c0c0">
                        <rect x="15" y="22" width="45" height="16" rx="2"/>
                        <rect x="55" y="26" width="25" height="8" rx="4"/>
                        <path d="M25 38 Q20 45 25 50 Q30 45 25 38"/>
                        <rect x="10" y="35" width="12" height="20" rx="6"/>
                        <circle cx="35" cy="30" r="8" fill="#808080"/>
                        <circle cx="35" cy="30" r="6" fill="#404040"/>
                    </g>
                    <circle cx="77" cy="30" r="2" fill="#ff4444"/>
                </svg>`
            },
            '沙漠之鷹': {
                type: 'pistol',
                icon: `<svg class="weapon-icon-svg" viewBox="0 0 100 60" fill="none">
                    <g fill="#b8860b">
                        <rect x="12" y="20" width="55" height="20" rx="3"/>
                        <rect x="62" y="24" width="22" height="12" rx="6"/>
                        <path d="M25 40 Q20 47 25 52 Q30 47 25 40"/>
                        <rect x="8" y="37" width="16" height="18" rx="8"/>
                        <rect x="58" y="18" width="2" height="6" fill="#ffaa00"/>
                    </g>
                    <rect x="18" y="25" width="40" height="6" fill="#daa520"/>
                    <circle cx="80" cy="30" r="2" fill="#ff4444"/>
                </svg>`
            },
            '格洛克17': {
                type: 'pistol',
                icon: `<svg class="weapon-icon-svg" viewBox="0 0 100 60" fill="none">
                    <g fill="#404040">
                        <rect x="15" y="20" width="50" height="20" rx="3"/>
                        <rect x="60" y="24" width="20" height="12" rx="6"/>
                        <path d="M25 40 Q20 47 25 52 Q30 47 25 40"/>
                        <rect x="10" y="37" width="14" height="18" rx="7"/>
                        <rect x="58" y="18" width="2" height="6" fill="#ffaa00"/>
                    </g>
                    <rect x="20" y="25" width="35" height="5" fill="#606060"/>
                    <circle cx="77" cy="30" r="2" fill="#ff4444"/>
                </svg>`
            },
            'AK-47': {
                type: 'rifle',
                icon: `<svg class="weapon-icon-svg" viewBox="0 0 100 60" fill="none">
                    <g fill="#654321">
                        <rect x="5" y="25" width="20" height="15" rx="7"/>
                        <rect x="20" y="22" width="45" height="16" rx="2"/>
                        <rect x="60" y="25" width="30" height="10" rx="5"/>
                        <path d="M30 38 Q25 45 30 50 Q35 45 30 38"/>
                        <rect x="25" y="35" width="12" height="20" rx="6"/>
                        <path d="M35 40 Q40 42 43 40 L45 45 Q40 47 35 45"/>
                        <rect x="35" y="38" width="8" height="15" rx="2" fill="#2f1b14"/>
                    </g>
                    <rect x="25" y="27" width="35" height="3" fill="#8b5a2b"/>
                    <circle cx="87" cy="30" r="2" fill="#ff4444"/>
                </svg>`
            },
            'M4A1': {
                type: 'rifle',
                icon: `<svg class="weapon-icon-svg" viewBox="0 0 100 60" fill="none">
                    <g fill="#2d4a2d">
                        <rect x="5" y="25" width="20" height="15" rx="7"/>
                        <rect x="20" y="22" width="45" height="16" rx="2"/>
                        <rect x="60" y="25" width="30" height="10" rx="5"/>
                        <path d="M30 38 Q25 45 30 50 Q35 45 30 38"/>
                        <rect x="25" y="35" width="12" height="20" rx="6"/>
                        <rect x="35" y="38" width="8" height="15" rx="2" fill="#1a1a1a"/>
                        <rect x="55" y="20" width="8" height="4" rx="2" fill="#4a6b4a"/>
                    </g>
                    <rect x="25" y="27" width="35" height="3" fill="#4a6b4a"/>
                    <circle cx="87" cy="30" r="2" fill="#ff4444"/>
                </svg>`
            },
            'AWP狙擊槍': {
                type: 'sniper',
                icon: `<svg class="weapon-icon-svg" viewBox="0 0 100 60" fill="none">
                    <g fill="#1a1a2e">
                        <rect x="2" y="25" width="25" height="15" rx="7"/>
                        <rect x="22" y="24" width="50" height="12" rx="2"/>
                        <rect x="65" y="26" width="32" height="8" rx="4"/>
                        <path d="M32 36 Q27 43 32 48 Q37 43 32 36"/>
                        <rect x="27" y="33" width="12" height="18" rx="6"/>
                        <ellipse cx="45" cy="20" rx="12" ry="4" fill="#333"/>
                        <path d="M60 36 L55 50 M65 36 L70 50" stroke="#666" stroke-width="2"/>
                    </g>
                    <rect x="27" y="28" width="38" height="2" fill="#2a2a4a"/>
                    <circle cx="93" cy="30" r="2" fill="#ff4444"/>
                </svg>`
            },
            '雷明登870': {
                type: 'shotgun',
                icon: `<svg class="weapon-icon-svg" viewBox="0 0 100 60" fill="none">
                    <g fill="#8b4513">
                        <rect x="5" y="20" width="25" height="20" rx="10"/>
                        <rect x="25" y="24" width="40" height="12" rx="2"/>
                        <rect x="60" y="22" width="25" height="7" rx="3"/>
                        <rect x="60" y="31" width="25" height="7" rx="3"/>
                        <path d="M35 36 Q30 43 35 48 Q40 43 35 36"/>
                        <rect x="30" y="33" width="12" height="18" rx="6"/>
                    </g>
                    <rect x="30" y="28" width="30" height="2" fill="#a0522d"/>
                    <circle cx="82" cy="25.5" r="1.5" fill="#ff4444"/>
                    <circle cx="82" cy="34.5" r="1.5" fill="#ff4444"/>
                </svg>`
            },
            'RPG-7火箭筒': {
                type: 'explosive',
                icon: `<svg class="weapon-icon-svg" viewBox="0 0 100 60" fill="none">
                    <g fill="#2d5a2d">
                        <ellipse cx="50" cy="35" rx="18" ry="15"/>
                        <circle cx="50" cy="20" r="4" fill="none" stroke="#ffaa00" stroke-width="2"/>
                        <rect x="48" y="15" width="4" height="8" fill="#ffaa00"/>
                        <path d="M35 25 Q50 30 65 25" stroke="#1a4a1a" stroke-width="1" fill="none"/>
                        <path d="M35 35 Q50 40 65 35" stroke="#1a4a1a" stroke-width="1" fill="none"/>
                        <path d="M35 45 Q50 50 65 45" stroke="#1a4a1a" stroke-width="1" fill="none"/>
                        <line x1="42" y1="25" x2="42" y2="45" stroke="#1a4a1a" stroke-width="0.5"/>
                        <line x1="50" y1="25" x2="50" y2="45" stroke="#1a4a1a" stroke-width="0.5"/>
                        <line x1="58" y1="25" x2="58" y2="45" stroke="#1a4a1a" stroke-width="0.5"/>
                    </g>
                    <circle cx="52" cy="18" r="1" fill="#ff4444"/>
                </svg>`
            }
        };

        // 獲取武器圖示和類型
        const weaponData = weaponIconMap[weapon.name];
        let weaponIcon = '';
        let weaponType = 'pistol';

        if (weaponData) {
            weaponIcon = weaponData.icon;
            weaponType = weaponData.type;
        } else {
            // 使用預設圖示
            weaponIcon = `<svg class="weapon-icon-svg" viewBox="0 0 100 60" fill="none">
                <g fill="#c0c0c0">
                    <rect x="15" y="22" width="45" height="16" rx="2"/>
                    <rect x="55" y="26" width="25" height="8" rx="4"/>
                    <path d="M25 38 Q20 45 25 50 Q30 45 25 38"/>
                    <rect x="10" y="35" width="12" height="20" rx="6"/>
                </g>
                <circle cx="77" cy="30" r="2" fill="#ff4444"/>
            </svg>`;
        }

        // 更新圖示顯示
        iconDisplay.innerHTML = weaponIcon;

        // 移除舊的類型類別並添加新的
        iconDisplay.className = iconDisplay.className.replace(/\b(pistol|rifle|sniper|shotgun|explosive)\b/g, '');
        iconDisplay.classList.add(weaponType);

        console.log(`更新武器圖示: ${weapon.name} (${weaponType})`);
    }

    updateWeaponSlots(player) {
        if (!player || !player.weapons) return;

        // 更新武器槽1
        const slot1 = document.getElementById('weaponSlot1');
        const slotWeapon1 = document.getElementById('slotWeapon1');
        if (slot1 && slotWeapon1) {
            slotWeapon1.textContent = player.weapons[0] ? player.weapons[0].name : '空';

            if (player.currentWeaponIndex === 0) {
                slot1.classList.add('active');
            } else {
                slot1.classList.remove('active');
            }

            if (!player.weapons[0]) {
                slot1.classList.add('empty');
            } else {
                slot1.classList.remove('empty');
            }
        }

        // 更新武器槽2
        const slot2 = document.getElementById('weaponSlot2');
        const slotWeapon2 = document.getElementById('slotWeapon2');
        if (slot2 && slotWeapon2) {
            slotWeapon2.textContent = player.weapons[1] ? player.weapons[1].name : '空';

            if (player.currentWeaponIndex === 1) {
                slot2.classList.add('active');
            } else {
                slot2.classList.remove('active');
            }

            if (!player.weapons[1]) {
                slot2.classList.add('empty');
            } else {
                slot2.classList.remove('empty');
            }
        }
    }
}

// 初始化遊戲
let game;

window.addEventListener('load', () => {
    console.log("開始初始化遊戲...");
    try {
        game = new Game();
        console.log("遊戲物件創建成功");
        game.start();
        console.log("遊戲啟動成功");
    } catch (error) {
        console.error("遊戲初始化錯誤:", error);
        alert("遊戲初始化失敗: " + error.message);
    }
});

// 添加淡出動畫CSS
const style = document.createElement('style');
style.textContent = `
    @keyframes fadeOut {
        0% { opacity: 1; transform: translate(-50%, -50%) scale(1); }
        100% { opacity: 0; transform: translate(-50%, -50%) scale(1.2); }
    }

    @keyframes coinFadeUp {
        0% { opacity: 1; transform: translateY(0); }
        100% { opacity: 0; transform: translateY(-30px); }
    }
`;
document.head.appendChild(style);