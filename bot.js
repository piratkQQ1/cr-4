const { Bot, InlineKeyboard } = require('grammy');

// Токен бота (ЗАМЕНИТЕ на свой токен!)
const BOT_TOKEN = '8455843933:AAFmTPjVwguFW51y9D1HzbhkFkbZ9OXa4IQ';

// Хранение статистики пользователей в памяти
const userList = new Map();

// Создание экземпляра бота
const bot = new Bot(BOT_TOKEN);

// ============== ПОДГОТОВЛЕННЫЕ ФУНКЦИИ ==============

function saveUser(userId) {
    if (!userList.has(userId)) {
        userList.set(userId, { win: 0, lose: 0 });
        console.log(`Пользователь ${userId} сохранен.`);
    }
    return userList.get(userId);
}

function changeUserStat(userId, isWin) {
    let user = userList.get(userId);
    
    if (!user) {
        user = saveUser(userId);
    }

    if (isWin) {
        user.win += 1;
    } else {
        user.lose += 1;
    }

    userList.set(userId, user);
    console.log(`Пользователь ${userId} обновился:`, user);
    return user;
}

// ============== КЛАВИАТУРЫ ==============

const menuKeyboard = new InlineKeyboard()
    .text('🎮 Играть', 'play');

const gameKeyboard = new InlineKeyboard()
    .text('🦅 Орёл', 'orel')
    .text('🪙 Решка', 'reshka')
    .row()
    .text('📊 Статистика', 'stat');

const replayKeyboard = new InlineKeyboard()
    .text('🔄 Сыграть ещё', 'replay')
    .row()
    .text('📊 Статистика', 'stat');

// ============== ИГРОВАЯ ЛОГИКА ==============

async function playGame(ctx, userChoice) {
    const userId = ctx.from.id;
    const userName = ctx.from.first_name || 'Игрок';
    
    // Генерация случайного результата
    const num = Math.random();
    const botChoice = num >= 0.5 ? 'orel' : 'reshka';
    const isWin = userChoice === botChoice;
    
    // Обновляем статистику
    changeUserStat(userId, isWin);
    
    // Определяем текст результата
    const choices = {
        orel: '🦅 Орёл',
        reshka: '🪙 Решка'
    };
    
    let resultMessage = '';
    if (isWin) {
        resultMessage = `🎉 ${userName}, ПОБЕДА! 🎉\n\n` +
                      `Ваш выбор: ${choices[userChoice]}\n` +
                      `Выпало: ${choices[botChoice]}\n\n` +
                      `Вы угадали! Отличная работа!`;
    } else {
        resultMessage = `😔 ${userName}, не повезло...\n\n` +
                       `Ваш выбор: ${choices[userChoice]}\n` +
                       `Выпало: ${choices[botChoice]}\n\n` +
                       `Попробуйте ещё раз!`;
    }
    
    // Отправляем результат
    await ctx.reply(resultMessage, { reply_markup: replayKeyboard });
}

// ============== КОМАНДЫ БОТА ==============

bot.command('start', async (ctx) => {
    const userId = ctx.from.id;
    const userName = ctx.from.first_name || 'Игрок';
    
    saveUser(userId);
    
    await ctx.reply(
        `👋 Привет, ${userName}!\n\n` +
        `🎮 Добро пожаловать в игру "Орёл или Решка"!\n\n` +
        `📌 Правила просты:\n` +
        `1. Выбирайте 🦅 Орёл или 🪙 Решка\n` +
        `2. Бот подбрасывает монету\n` +
        `3. Если угадали - победа!\n\n` +
        `Начнём игру?`,
        { reply_markup: menuKeyboard }
    );
});

bot.command('help', async (ctx) => {
    await ctx.reply(
        `🤖 Помощь по игре "Орёл или Решка":\n\n` +
        `📌 Основные команды:\n` +
        `/start - начать игру\n` +
        `/stat - ваша статистика\n` +
        `/help - эта справка\n\n` +
        `🎮 Как играть:\n` +
        `1. Нажмите "🎮 Играть"\n` +
        `2. Выберите 🦅 Орёл или 🪙 Решка\n` +
        `3. Смотрите результат!\n` +
        `4. Нажмите "🔄 Сыграть ещё" для повторной игры\n\n` +
        `📊 Статистика сохраняется в памяти бота.`
    );
});

bot.command('stat', async (ctx) => {
    const userId = ctx.from.id;
    let user = userList.get(userId);
    
    if (!user) {
        user = saveUser(userId);
    }
    
    const totalGames = user.win + user.lose;
    const winRate = totalGames > 0 ? ((user.win / totalGames) * 100).toFixed(1) : 0;
    
    await ctx.reply(
        `📊 Статистика игрока:\n\n` +
        `✅ Побед: ${user.win}\n` +
        `❌ Поражений: ${user.lose}\n` +
        `🎯 Всего игр: ${totalGames}\n` +
        `📈 Процент побед: ${winRate}%\n\n` +
        `Продолжайте в том же духе! 💪`,
        { reply_markup: replayKeyboard }
    );
});

// ============== ОБРАБОТКА КНОПОК ==============

bot.on('callback_query:data', async (ctx) => {
    const callbackData = ctx.callbackQuery.data;
    const userId = ctx.from.id;
    
    // Всегда отвечаем на нажатие кнопки
    await ctx.answerCallbackQuery();
    
    switch (callbackData) {
        case 'play':
            saveUser(userId);
            await ctx.reply(
                `🎯 Выберите сторону монеты:\n\n` +
                `🦅 Орёл - аверс (герб)\n` +
                `🪙 Решка - реверс (номинал)`,
                { reply_markup: gameKeyboard }
            );
            break;
            
        case 'replay':
            await ctx.reply(
                `🎯 Снова выбирайте:\n\n` +
                `🦅 Орёл или 🪙 Решка?`,
                { reply_markup: gameKeyboard }
            );
            break;
            
        case 'orel':
            await playGame(ctx, 'orel');
            break;
            
        case 'reshka':
            await playGame(ctx, 'reshka');
            break;
            
        case 'stat':
            let user = userList.get(userId);
            if (!user) {
                user = saveUser(userId);
            }
            
            const totalGames = user.win + user.lose;
            const winRate = totalGames > 0 ? ((user.win / totalGames) * 100).toFixed(1) : 0;
            
            await ctx.reply(
                `📊 Ваша статистика:\n\n` +
                `✅ Побед: ${user.win}\n` +
                `❌ Поражений: ${user.lose}\n` +
                `📈 Процент побед: ${winRate}%`,
                { reply_markup: replayKeyboard }
            );
            break;
    }
});

// ============== ОБРАБОТКА ЛЮБЫХ СООБЩЕНИЙ ==============

bot.on('message', async (ctx) => {
    // Игнорируем команды (они обрабатываются отдельно)
    if (ctx.message.text && ctx.message.text.startsWith('/')) {
        return;
    }
    
    // На любое текстовое сообщение отвечаем подсказкой
    if (ctx.message.text) {
        await ctx.reply(
            `🤖 Я - бот для игры "Орёл или Решка"!\n\n` +
            `Используйте /start для начала игры\n` +
            `Или /help для получения справки`
        );
    }
});

// ============== ЗАПУСК БОТА ==============

bot.catch((err) => {
    console.error('❌ Ошибка в боте:', err);
});

console.log('🤖 Бот запускается...');
console.log('📱 Откройте Telegram и найдите своего бота');
console.log('🔗 Используйте /start для начала игры');

bot.start();