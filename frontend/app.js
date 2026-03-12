// Main Application Logic - Shadow AI

// State Management
const state = {
    currentView: 'chat', 
    token: localStorage.getItem('shadow_token') || null,
    user: localStorage.getItem('shadow_user') || 'GUEST',
    currentSessionId: null,
    voiceEnabled: localStorage.getItem('shadow_voice') !== 'false'
};

function toggleVoice(enabled) {
    state.voiceEnabled = enabled;
    localStorage.setItem('shadow_voice', enabled);
}

// API Configuration
const API_BASE = 'http://localhost:8000';

// --- View Templates (Streamlined) --- //

const views = {
    chat: `
        <div class="flex h-full w-full bg-cyber-black view-enter">
            <!-- Left Panel: Avatar & Info -->
            <div class="hidden md:flex w-1/4 max-w-sm cyber-panel border-r border-t-0 border-b-0 border-l-0 flex-col items-center py-10 px-6 justify-between relative shadow-[10px_0_30px_rgba(0,0,0,0.8)] z-10">
                <div class="w-full">
                    <div class="relative w-48 h-48 mx-auto mb-6 animate-float">
                        <div class="absolute inset-0 bg-cyber-blue rounded-full blur-[40px] opacity-20"></div>
                        <img id="chatAvatar" src="assets/cyber_hooded_avatar.png" class="w-full h-full object-cover rounded-full border border-cyber-blue relative z-10 transition-shadow duration-500" />
                    </div>
                    
                    <h2 class="text-center font-orbitron text-3xl mb-1 text-white trackling-wider">SHADOW</h2>
                    <p class="text-center text-cyber-textSecondary text-sm uppercase tracking-[0.3em] font-rajdhani border-b border-cyber-blue/30 pb-4 mb-4">Neural Assistant</p>
                    
                    <div class="space-y-3 text-sm font-rajdhani">
                        <div class="flex justify-between">
                            <span class="text-cyber-gray">STATUS:</span>
                            <span class="text-cyber-blue animate-pulse">ONLINE</span>
                        </div>
                        <div class="flex justify-between">
                            <span class="text-cyber-gray">USER_ID:</span>
                            <span class="text-white" id="displayUsername">GUEST</span>
                        </div>
                    </div>
                </div>
                
                <div class="space-y-4 w-full">
                    <button onclick="startNewSession()" class="cyber-btn w-full text-sm">NEW COMM LINK</button>
                    
                    <div class="flex items-center justify-between px-2 py-3 cyber-panel rounded border-cyber-blue/30 bg-cyber-blue/5">
                        <span class="text-xs font-orbitron text-cyber-blue tracking-tighter">NEURAL VOICE</span>
                        <label class="relative inline-flex items-center cursor-pointer">
                            <input type="checkbox" id="voiceToggle" class="sr-only peer" ${state.voiceEnabled ? 'checked' : ''} onchange="toggleVoice(this.checked)">
                            <div class="w-11 h-6 bg-cyber-gray peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-cyber-blue"></div>
                        </label>
                    </div>
                </div>
            </div>

            <!-- Right Panel: Chat Interface -->
            <div class="flex-1 flex flex-col h-full relative z-0">
                <!-- Background overlay -->
                <div class="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGNpcmNsZSBjeD0iMjAiIGN5PSIyMCIgcj0iMSIgZmlsbD0icmdiYSgwLCAyNDMsIDI1NSwgMC4xKSIvPjwvc3ZnPg==')] opacity-30 pointer-events-none"></div>
                
                <!-- Chat Window -->
                <div id="chatWindow" class="flex-1 overflow-y-auto p-4 md:p-8 flex flex-col gap-6 custom-scrollbar relative z-10">
                    <div class="flex gap-4 w-full md:w-4/5">
                        <img src="assets/cyber_hooded_avatar.png" class="w-10 h-10 rounded-full border border-cyber-blue self-end" />
                        <div class="cyber-panel p-4 rounded-tr-2xl rounded-tl-sm rounded-br-2xl rounded-bl-2xl text-white font-rajdhani relative">
                            <div class="absolute -left-[5px] bottom-0 w-[5px] h-[5px] bg-cyber-blue"></div>
                            System online. I am Shadow. How may I assist your operations today?
                        </div>
                    </div>
                </div>

                <!-- Input Area -->
                <div class="p-4 md:p-6 border-t border-cyber-blue/20 bg-[#070707] relative z-10">
                    <div id="imagePreviewContainer" class="hidden mb-4 p-2 cyber-panel inline-block relative">
                        <img id="imagePreview" src="" class="h-20 rounded border border-cyber-blue" />
                        <button onclick="clearImage()" class="absolute -top-2 -right-2 bg-cyber-red text-white rounded-full w-5 h-5 flex items-center justify-center text-xs">X</button>
                    </div>
                    <form id="chatForm" class="flex gap-2 max-w-4xl mx-auto items-end" onsubmit="handleSendMessage(event)">
                        <div class="relative flex-1">
                            <div class="absolute inset-0 bg-cyber-blue/10 rounded pointer-events-none"></div>
                            <textarea id="chatInput" rows="1" class="w-full bg-transparent border border-cyber-blue/30 text-white p-4 pr-12 focus:outline-none focus:border-cyber-blue focus:shadow-[0_0_15px_rgba(0,243,255,0.2)] rounded resize-none font-rajdhani text-lg transition-all" placeholder="Initiate comms..."></textarea>
                            
                            <label for="imageUpload" class="absolute right-3 bottom-3 cursor-pointer text-cyber-blue hover:text-white transition-colors">
                                <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
                                <input type="file" id="imageUpload" class="hidden" accept="image/*" onchange="handleImageSelect(event)" />
                            </label>
                        </div>
                        <button type="submit" id="sendBtn" class="cyber-btn px-6 py-4 h-[60px] flex items-center justify-center rounded">
                            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"></path></svg>
                        </button>
                    </form>
                </div>
            </div>
        </div>
    `
};

// --- Core Functions --- //

function renderView(viewName) {
    const appContainer = document.getElementById('app');
    appContainer.innerHTML = views[viewName] || views.chat;
    state.currentView = viewName;

    setTimeout(() => {
        const viewEl = appContainer.querySelector('.view-enter');
        if (viewEl) viewEl.classList.add('view-enter-active');
    }, 10);

    if (viewName === 'chat') {
        initChatBehavior();
    }
}

function navigate(viewName) {
    renderView(viewName);
}
// --- View Logic Initialize --- //

function initChatBehavior() {
    const displayUsername = document.getElementById('displayUsername');
    if (displayUsername) {
        displayUsername.innerText = state.user || 'GUEST';
    }

    const input = document.getElementById('chatInput');
    if (input) {
        input.addEventListener('keydown', function (e) {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSendMessage(e);
            }
        });
    }
}

// Initial App Load
document.addEventListener('DOMContentLoaded', () => {
    // Check for existing session token
    if (state.token) {
        state.user = localStorage.getItem('shadow_user') || 'GUEST';
    }
    renderView('chat');
});
