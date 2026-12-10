
        // Música de fondo con reproductor. La canción va incrustada en este mismo
        // archivo aparte dentro de la carpeta audio/.
        const MUSIC_SRC = 'audio/index-musica.mp3';

        (function () {
            const $ = id => document.getElementById(id);
            const audio = $('bg-music'), player = $('player');
            const btnPlay = $('btn-play'), btnMute = $('btn-mute'), btnLoop = $('btn-loop');
            const btnBack = $('btn-back'), btnFwd = $('btn-fwd');
            const seek = $('seek'), vol = $('vol'), tCur = $('t-cur'), tDur = $('t-dur');

            // La música está en un archivo aparte (se enlaza, no se incrusta)
            audio.src = MUSIC_SRC;
            audio.loop = true;
            audio.volume = 0.6;
            let lastVol = 0.6;

            const fmt = s => {
                if (!isFinite(s)) s = 0;
                s = Math.max(0, Math.floor(s));
                return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
            };
            const fill = el => el.style.setProperty('--fill', ((el.value - el.min) / (el.max - el.min) * 100) + '%');

            // ---- Estado visual ----
            function syncPlay() {
                const playing = !audio.paused && !audio.ended;
                btnPlay.dataset.state = playing ? 'playing' : 'paused';
                btnPlay.setAttribute('aria-label', playing ? 'Pausar música' : 'Reproducir música');
            }
            function syncVolume() {
                const muted = audio.muted || audio.volume === 0;
                btnMute.dataset.state = muted ? 'muted' : 'on';
                btnMute.setAttribute('aria-label', muted ? 'Activar sonido' : 'Silenciar');
                vol.value = muted ? 0 : Math.round(audio.volume * 100);
                fill(vol);
            }
            let dragging = false;
            function syncTime() {
                tDur.textContent = fmt(audio.duration);
                if (dragging) return;
                const d = audio.duration;
                seek.value = d ? audio.currentTime / d * 1000 : 0;
                fill(seek);
                tCur.textContent = fmt(audio.currentTime);
            }
            ['play', 'pause', 'ended', 'playing'].forEach(e => audio.addEventListener(e, syncPlay));
            ['timeupdate', 'loadedmetadata', 'durationchange'].forEach(e => audio.addEventListener(e, syncTime));
            audio.addEventListener('volumechange', syncVolume);
            syncPlay(); syncVolume(); syncTime();

            // ---- Controles ----
            btnPlay.addEventListener('click', () => {
                if (audio.paused) audio.play().catch(() => {}); else audio.pause();
            });
            btnMute.addEventListener('click', () => {
                if (audio.muted || audio.volume === 0) {
                    audio.muted = false;
                    if (audio.volume === 0) audio.volume = lastVol || 0.6;
                } else {
                    lastVol = audio.volume;
                    audio.muted = true;
                }
            });
            vol.addEventListener('input', () => {
                const v = vol.value / 100;
                audio.muted = false;
                audio.volume = v;
                if (v > 0) lastVol = v;
                fill(vol);
            });
            btnLoop.addEventListener('click', () => {
                audio.loop = !audio.loop;
                btnLoop.setAttribute('aria-pressed', String(audio.loop));
            });
            const jump = s => {
                const d = audio.duration || 0;
                audio.currentTime = Math.min(Math.max(audio.currentTime + s, 0), Math.max(d - 0.05, 0));
            };
            btnBack.addEventListener('click', () => jump(-10));
            btnFwd.addEventListener('click', () => jump(10));

            seek.addEventListener('pointerdown', () => { dragging = true; });
            ['pointerup', 'pointercancel', 'change', 'blur'].forEach(e => seek.addEventListener(e, () => { dragging = false; }));
            seek.addEventListener('input', () => {
                const d = audio.duration || 0;
                audio.currentTime = seek.value / 1000 * d;
                tCur.textContent = fmt(audio.currentTime);
                fill(seek);
            });

            // ---- Abrir al tocar el reproductor, cerrar al tocar fuera ----
            const open = () => player.classList.add('open');
            const close = () => player.classList.remove('open');
            player.addEventListener('click', open);
            player.addEventListener('focusin', open);
            document.addEventListener('pointerdown', e => { if (!player.contains(e.target)) close(); }, true);
            document.addEventListener('keydown', e => {
                if (e.key === 'Escape') { close(); if (player.contains(document.activeElement)) document.activeElement.blur(); }
            });

            // ---- Arranque: los navegadores bloquean el sonido automático ----
            // Si no arranca solo, empieza con el primer toque, clic o tecla de la persona.
            const gestures = ['pointerup', 'touchend', 'click', 'keydown'];
            function stopWaiting() { gestures.forEach(e => window.removeEventListener(e, onGesture, true)); }
            function onGesture(e) {
                if (e.type === 'keydown' && e.key === 'Escape') return;
                if (btnPlay.contains(e.target)) return;   // ese botón se encarga solo
                audio.play().then(stopWaiting).catch(() => {});
            }
            audio.play().then(stopWaiting).catch(() => {
                gestures.forEach(e => window.addEventListener(e, onGesture, true));
            });

            // Controles del sistema (pantalla de bloqueo, teclas multimedia)
            if ('mediaSession' in navigator && window.MediaMetadata) {
                try {
                    navigator.mediaSession.metadata = new MediaMetadata({ title: 'Coming Up Roses', artist: 'Harry Styles' });
                    navigator.mediaSession.setActionHandler('play', () => audio.play());
                    navigator.mediaSession.setActionHandler('pause', () => audio.pause());
                } catch (err) {}
            }
        })();
    