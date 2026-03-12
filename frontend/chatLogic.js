// Shadow Chat Logic

function startNewSession() {
    state.currentSessionId = null;
    state.selectedImageData = null; // Clear image state
    const chatWindow = document.getElementById('chatWindow');
    if (chatWindow) {
        chatWindow.innerHTML = `
            <div class="flex gap-4 w-full md:w-4/5 animate-float">
                <img src="assets/cyber_hooded_avatar.png" class="w-10 h-10 rounded-full border border-cyber-blue self-end" />
                <div class="cyber-panel p-4 rounded-tr-2xl rounded-tl-sm rounded-br-2xl rounded-bl-2xl text-white font-rajdhani relative">
                    <div class="absolute -left-[5px] bottom-0 w-[5px] h-[5px] bg-cyber-blue"></div>
                    System online. I am Shadow. Comm link refreshed. What is your objective?
                </div>
            </div>
        `;
    }
    clearImage();
}

async function loadSession(sessionId) {
    state.currentSessionId = sessionId;

    const chatWindow = document.getElementById('chatWindow');
    if (!chatWindow) return;

    chatWindow.innerHTML = `<div class="text-center text-cyber-blue animate-pulse mt-10">Accessing neural archives...</div>`;

    try {
        let res;
        try {
            res = await fetch(`${API_BASE}/api/chat/sessions/${sessionId}`, {
                headers: { 'Authorization': `Bearer ${state.token}` }
            });
        } catch (fetchErr) {
            throw new Error("Cannot connect to server. Ensure FastAPI backend is running on port 8000.");
        }

        if (!res.ok) throw new Error("Failed to load session");

        const contentType = res.headers.get("content-type");
        if (contentType && contentType.includes("text/html")) {
            throw new Error("API response is HTML instead of JSON. Check if Python backend is running on port 8000.");
        }

        const data = await res.json();
        chatWindow.innerHTML = '';

        data.messages.forEach(msg => {
            appendMessage(msg.role, msg.content);
        });

        scrollToBottom();
    } catch (err) {
        chatWindow.innerHTML = `<div class="text-center text-cyber-red mt-10">Archive corrupted: ${err.message}</div>`;
    }
}

function appendMessage(role, content) {
    const chatWindow = document.getElementById('chatWindow');
    if (!chatWindow) return;

    const div = document.createElement('div');

    if (role === 'user') {
        div.className = "flex gap-4 w-full md:w-4/5 self-end justify-end";
        div.innerHTML = `
            <div class="cyber-panel p-4 rounded-tl-2xl rounded-tr-sm rounded-br-2xl rounded-bl-2xl text-white font-rajdhani relative bg-cyber-blue/10 border-cyber-blue/30 max-w-full">
                <div class="absolute -right-[5px] bottom-0 w-[5px] h-[5px] bg-cyber-blue"></div>
                ${state.selectedImageData ? `<img src="data:image/jpeg;base64,${state.selectedImageData}" class="max-w-xs mb-3 rounded border border-cyber-blue" />` : ''}
                ${escapeHTML(content).replace(/\n/g, '<br/>')}
            </div>
        `;
    } else {
        div.className = "flex gap-4 w-full md:w-4/5";
        div.innerHTML = `
            <img src="assets/cyber_hooded_avatar.png" class="w-10 h-10 rounded-full border border-cyber-blue self-end" />
            <div class="cyber-panel p-4 rounded-tr-2xl rounded-tl-sm rounded-br-2xl rounded-bl-2xl text-white font-rajdhani relative">
                <div class="absolute -left-[5px] bottom-0 w-[5px] h-[5px] bg-cyber-blue"></div>
                ${formatAIResponse(content)}
            </div>
        `;
    }

    chatWindow.appendChild(div);
}

function appendTypingIndicator() {
    const chatWindow = document.getElementById('chatWindow');
    const div = document.createElement('div');
    div.id = 'typingIndicator';
    div.className = "flex gap-4 w-full md:w-4/5";
    div.innerHTML = `
        <img src="assets/cyber_hooded_avatar.png" class="w-10 h-10 rounded-full border border-cyber-blue self-end opacity-50" />
        <div class="cyber-panel p-4 rounded-tr-2xl rounded-tl-sm rounded-br-2xl rounded-bl-2xl relative flex gap-1 items-center h-[52px]">
            <div class="absolute -left-[5px] bottom-0 w-[5px] h-[5px] bg-cyber-blue"></div>
            <div class="w-2 h-2 rounded-full bg-cyber-blue typing-dot"></div>
            <div class="w-2 h-2 rounded-full bg-cyber-blue typing-dot"></div>
            <div class="w-2 h-2 rounded-full bg-cyber-blue typing-dot"></div>
        </div>
    `;
    chatWindow.appendChild(div);
    scrollToBottom();
}

function removeTypingIndicator() {
    const indicator = document.getElementById('typingIndicator');
    if (indicator) indicator.remove();
}

function scrollToBottom() {
    const chatWindow = document.getElementById('chatWindow');
    if (chatWindow) {
        chatWindow.scrollTop = chatWindow.scrollHeight;
    }
}

async function handleSendMessage(event) {
    if (event) event.preventDefault();

    const input = document.getElementById('chatInput');
    const message = input.value.trim();

    if (!message) return;

    // Clear input
    input.value = '';
    input.style.height = 'auto'; // reset textarea height if auto-scaling

    // Show user message
    appendMessage('user', message);
    scrollToBottom();

    // Show AI typing
    appendTypingIndicator();

    // Trigger avatar glow
    const avatar = document.getElementById('chatAvatar');
    if (avatar) avatar.classList.add('shadow-[0_0_40px_rgba(0,243,255,0.8)]');

    try {
        const payload = { 
            message: message,
            image_data: state.selectedImageData
        };
        
        if (state.currentSessionId) {
            payload.session_id = state.currentSessionId;
        }

        // Clear state after reading
        state.selectedImageData = null;
        clearImage();

        const headers = { 'Content-Type': 'application/json' };
        if (state.token) {
            headers['Authorization'] = `Bearer ${state.token}`;
        }
        
        let res;
        try {
            res = await fetch(`${API_BASE}/api/chat/message`, {
                method: 'POST',
                headers: headers,
                body: JSON.stringify(payload)
            });
        } catch (fetchErr) {
            throw new Error("Cannot connect to server. Ensure FastAPI backend is running on port 8000.");
        }

        if (!res.ok) throw new Error("API Connection Failed");

        const contentType = res.headers.get("content-type");
        if (contentType && contentType.includes("text/html")) {
            throw new Error("API response is HTML instead of JSON. Check if Python backend is running on port 8000.");
        }

        const data = await res.json();

        // Update session ID if it was newly created
        if (data.session_id && !state.currentSessionId) {
            state.currentSessionId = data.session_id;
        }

        removeTypingIndicator();
        appendMessage('assistant', data.reply);
        
        // Voice synthesis enhancement
        if (state.voiceEnabled) {
            speakResponse(data.reply);
        }

    } catch (err) {
        removeTypingIndicator();
        appendMessage('assistant', `[ERROR_LOG]: Connection interrupted. ${err.message}`);
    } finally {
        scrollToBottom();
        if (avatar) {
            setTimeout(() => {
                avatar.classList.remove('shadow-[0_0_40px_rgba(0,243,255,0.8)]');
            }, 1000);
        }
    }
}

// Voice Synthesis engine
function speakResponse(text) {
    if (!window.speechSynthesis) return;

    // Cancel any ongoing speech
    window.speechSynthesis.cancel();

    // Clean text for speech (remove markdown symbols)
    const cleanText = text.replace(/[*#`_\[\]()]/g, '').replace(/!\[.*?\]\(.*?\)/g, '');

    const utterance = new SpeechSynthesisUtterance(cleanText);
    
    // Attempt to find a "cool" robot-like voice or just a clear one
    const voices = window.speechSynthesis.getVoices();
    const targetVoice = voices.find(v => v.lang.includes('en-GB') || v.name.includes('Google') || v.name.includes('Neural')) || voices[0];
    
    if (targetVoice) utterance.voice = targetVoice;
    utterance.pitch = 0.8; // Slightly lower pitch for a tactical feel
    utterance.rate = 1.0;

    const avatar = document.getElementById('chatAvatar');
    
    utterance.onstart = () => {
        if (avatar) avatar.classList.add('speaking-glow');
    };
    
    utterance.onend = () => {
        if (avatar) avatar.classList.remove('speaking-glow');
    };

    window.speechSynthesis.speak(utterance);
}

// Helpers
function escapeHTML(str) {
    return str.replace(/[&<>'"]/g,
        tag => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            "'": '&#39;',
            '"': '&quot;'
        }[tag] || tag)
    );
}

function formatAIResponse(str) {
    if (!marked) return str;
    
    // Configure marked for Prism highlighting
    marked.setOptions({
        highlight: function(code, lang) {
            if (Prism.languages[lang]) {
                return Prism.highlight(code, Prism.languages[lang], lang);
            } else {
                return code;
            }
        },
        breaks: true,
        gfm: true
    });

    return marked.parse(str);
}

// Multimodal Helpers
function handleImageSelect(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(e) {
        const base64Content = e.target.result.split(',')[1];
        state.selectedImageData = base64Content;
        
        const preview = document.getElementById('imagePreview');
        const container = document.getElementById('imagePreviewContainer');
        if (preview && container) {
            preview.src = e.target.result;
            container.classList.remove('hidden');
        }
    };
    reader.readAsDataURL(file);
}

function clearImage() {
    state.selectedImageData = null;
    const preview = document.getElementById('imagePreview');
    const container = document.getElementById('imagePreviewContainer');
    const input = document.getElementById('imageUpload');
    if (preview) preview.src = '';
    if (container) container.classList.add('hidden');
    if (input) input.value = '';
}
