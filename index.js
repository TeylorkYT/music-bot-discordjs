require('dotenv').config();
const { Client, GatewayIntentBits, Events } = require('discord.js');
const { Player } = require('discord-player');
const { DefaultExtractors } = require('@discord-player/extractor');

// 1. Inicializar el cliente de Discord con los permisos necesarios (Intents)
const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildVoiceStates, // Necesario para que el bot se una a los canales de voz
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent    // Necesario para leer comandos de chat
    ]
});

// 2. Configurar el reproductor de música
const player = new Player(client);

client.on(Events.ClientReady, async () => {
    // Cargar los extractores por defecto (YouTube, Spotify, SoundCloud, etc.)
    await player.extractors.loadMulti(DefaultExtractors);
    console.log(`¡Bot conectado exitosamente como ${client.user.tag}!`);
});

// 2.5 Eventos del reproductor para avisos y manejo de errores (MUY RECOMENDADO)
player.events.on('playerStart', (queue, track) => {
    queue.metadata.channel.send(`▶️ Empezando a reproducir: **${track.title}**`);
});

player.events.on('error', (queue, error) => {
    console.error(`[Error de la Cola]:`, error.message);
});

player.events.on('playerError', (queue, error) => {
    console.error(`[Error del Reproductor/Audio]:`, error.message);
});

// 3. Escuchar mensajes para ejecutar comandos
client.on('messageCreate', async (message) => {
    // Ignorar mensajes de otros bots o que no empiecen con el prefijo '!'
    if (message.author.bot || !message.content.startsWith('!')) return;

    const args = message.content.slice(1).trim().split(/ +/);
    const command = args.shift().toLowerCase();

    if (command === 'play') {
        const voiceChannel = message.member.voice.channel;
        
        // Validación de calidad de código: Comprobar que el usuario esté en un canal de voz
        if (!voiceChannel) {
            return message.reply('❌ ¡Debes estar conectado a un canal de voz para usar este comando!');
        }

        const query = args.join(' ');
        if (!query) {
            return message.reply('❌ Por favor, indica el nombre de una canción o un enlace. Ejemplo: `!play shape of you`');
        }

        try {
            message.reply(`🔍 Buscando **${query}**...`);
            
            // Reproducir la canción o añadirla a la cola si ya hay algo sonando
            const { track } = await player.play(voiceChannel, query, {
                nodeOptions: {
                    metadata: message // Guardamos el mensaje original para poder enviar actualizaciones
                }
            });

            message.channel.send(`🎶 Se ha añadido a la cola: **${track.title}**`);
        } catch (error) {
            console.error('Error al reproducir la canción:', error);
            message.channel.send('❌ Hubo un error al intentar reproducir la canción. Puede que el enlace no sea válido.');
        }
    }
    
    if (command === 'stop') {
        const queue = player.nodes.get(message.guild.id);
        if (!queue || !queue.isPlaying()) {
            return message.reply('❌ No hay ninguna canción reproduciéndose en este momento.');
        }
        
        queue.delete(); // Elimina la cola y desconecta al bot
        message.reply('🛑 Música detenida y bot desconectado.');
    }
});

// 4. Conectar el bot usando el Token (almacenado de forma segura)
client.login(process.env.DISCORD_TOKEN);
