// Chat page JavaScript - Demo Mode Enabled
document.addEventListener('DOMContentLoaded', function() {
    initializeChat();
    setupEventListeners();
    loadConversationStarters();
});

function initializeChat() {
    console.log('Chat initialized in demo mode');
}

function setupEventListeners() {
    // Send button
    const sendBtn = document.getElementById('send-btn');
    const chatInput = document.getElementById('chat-input');
    
    if (sendBtn) {
        sendBtn.addEventListener('click', sendMessage);
    }
    
    if (chatInput) {
        chatInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                sendMessage();
            }
        });
        
        chatInput.addEventListener('input', function() {
            const sendBtn = document.getElementById('send-btn');
            sendBtn.disabled = this.value.trim().length === 0;
        });
    }
    
    // Suggestion buttons
    document.querySelectorAll('.suggestion-item').forEach(item => {
        item.addEventListener('click', function() {
            const message = this.getAttribute('data-message');
            document.getElementById('chat-input').value = message;
            sendMessage();
        });
    });
    
    // Level selector
    const levelSelector = document.getElementById('level-selector');
    if (levelSelector) {
        levelSelector.addEventListener('change', function() {
            console.log('Level changed to:', this.value);
        });
    }
}

async function sendMessage() {
    const input = document.getElementById('chat-input');
    const message = input.value.trim();
    
    if (!message) return;
    
    // Display user message
    displayMessage(message, 'user');
    input.value = '';
    
    // Show typing indicator
    showTypingIndicator();
    
    try {
        const level = document.getElementById('level-selector').value;
        
        const response = await fetch('/api/chat/message', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ 
                message: message,
                level: level 
            })
        });
        
        if (!response.ok) {
            throw new Error('Failed to send message');
        }
        
        const data = await response.json();
        hideTypingIndicator();
        displayMessage(data.response, 'ai');
        
        // Update suggestions if provided
        if (data.suggestions) {
            updateSuggestions(data.suggestions);
        }
        
    } catch (error) {
        console.error('Error sending message:', error);
        hideTypingIndicator();
        displayMessage('Sorry, I\'m having trouble connecting right now. Please try again.', 'ai');
    }
}

function displayMessage(content, sender) {
    const messagesContainer = document.getElementById('chat-messages');
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${sender}-message`;
    
    const now = new Date();
    const timeString = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    
    messageDiv.innerHTML = `
        <div class="message-avatar">
            <i class="fas fa-${sender === 'ai' ? 'robot' : 'user'}"></i>
        </div>
        <div class="message-content">
            <p>${formatMessage(content)}</p>
        </div>
        <div class="message-time">${timeString}</div>
    `;
    
    messagesContainer.appendChild(messageDiv);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

function formatMessage(content) {
    return content
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.*?)\*/g, '<em>$1</em>')
        .replace(/\n/g, '<br>');
}

function showTypingIndicator() {
    const messagesContainer = document.getElementById('chat-messages');
    
    // Remove existing typing indicator
    const existing = messagesContainer.querySelector('.typing-indicator');
    if (existing) {
        existing.remove();
    }
    
    const typingDiv = document.createElement('div');
    typingDiv.className = 'typing-indicator';
    typingDiv.innerHTML = `
        <div class="message-avatar">
            <i class="fas fa-robot"></i>
        </div>
        <div class="message-content">
            <div class="typing-dots">
                <span></span>
                <span></span>
                <span></span>
            </div>
        </div>
    `;
    
    messagesContainer.appendChild(typingDiv);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

function hideTypingIndicator() {
    const typingIndicator = document.querySelector('.typing-indicator');
    if (typingIndicator) {
        typingIndicator.remove();
    }
}

function updateSuggestions(suggestions) {
    const suggestionsContainer = document.getElementById('chat-suggestions');
    if (!suggestionsContainer || !suggestions) return;
    
    suggestionsContainer.innerHTML = '';
    
    suggestions.forEach(suggestion => {
        const suggestionDiv = document.createElement('div');
        suggestionDiv.className = 'suggestion-item';
        suggestionDiv.setAttribute('data-message', suggestion);
        suggestionDiv.innerHTML = `
            <i class="fas fa-lightbulb"></i>
            <span>${suggestion}</span>
        `;
        
        suggestionDiv.addEventListener('click', function() {
            document.getElementById('chat-input').value = suggestion;
            sendMessage();
        });
        
        suggestionsContainer.appendChild(suggestionDiv);
    });
}

function loadConversationStarters() {
    // Initial conversation starters are already in the HTML
    console.log('Conversation starters loaded');
}

class ChatPage {
    constructor() {
        this.socket = null;
        this.currentConversationId = null;
        this.isRecording = false;
        this.mediaRecorder = null;
        this.recordedChunks = [];
        this.user = null;
        
        this.init();
    }

    init() {
        this.checkAuth();
        this.setupEventListeners();
        this.initializeSocket();
        this.loadChatHistory();
        this.loadUserSettings();
    }

    checkAuth() {
        const token = localStorage.getItem('token');
        if (!token) {
            window.location.href = '/login';
            return;
        }
        
        // Decode token to get user info
        try {
            const payload = JSON.parse(atob(token.split('.')[1]));
            this.user = payload;
            document.getElementById('user-name').textContent = payload.firstName || 'User';
        } catch (error) {
            console.error('Invalid token:', error);
            localStorage.removeItem('token');
            window.location.href = '/login';
        }
    }

    setupEventListeners() {
        // Chat form submission
        document.getElementById('chat-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.sendMessage();
        });

        // Chat input handling
        const chatInput = document.getElementById('chat-input');
        chatInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                this.sendMessage();
            }
        });

        chatInput.addEventListener('input', () => {
            this.updateCharacterCount();
            this.autoResizeTextarea();
        });

        // Voice recording
        document.getElementById('voice-btn').addEventListener('click', () => {
            this.openVoiceModal();
        });

        // Conversation starters
        document.querySelectorAll('.starter-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const message = btn.dataset.message;
                this.sendStarterMessage(message);
            });
        });

        // Clear history
        document.getElementById('clear-history').addEventListener('click', () => {
            this.clearChatHistory();
        });

        // Settings changes
        document.getElementById('difficulty-level').addEventListener('change', (e) => {
            this.updateUserSettings('difficultyLevel', e.target.value);
        });

        document.getElementById('focus-area').addEventListener('change', (e) => {
            this.updateUserSettings('focusArea', e.target.value);
        });

        // Export chat
        document.getElementById('export-chat').addEventListener('click', () => {
            this.exportChat();
        });

        // User dropdown
        document.getElementById('user-dropdown-btn').addEventListener('click', () => {
            const dropdown = document.getElementById('user-dropdown-menu');
            dropdown.classList.toggle('show');
        });

        // Close dropdown when clicking outside
        document.addEventListener('click', (e) => {
            if (!e.target.closest('.user-dropdown')) {
                document.getElementById('user-dropdown-menu').classList.remove('show');
            }
        });
    }

    initializeSocket() {
        // Initialize Socket.IO connection for real-time chat
        if (typeof io !== 'undefined') {
            this.socket = io();
            
            this.socket.on('connect', () => {
                console.log('Connected to chat server');
                this.socket.emit('join-chat', { userId: this.user.userId });
            });

            this.socket.on('ai-response', (data) => {
                this.displayMessage(data.message, 'ai');
                this.hideTypingIndicator();
            });

            this.socket.on('error', (error) => {
                console.error('Chat error:', error);
                this.showToast('Chat error: ' + error.message, 'error');
                this.hideTypingIndicator();
            });
        }
    }

    async sendMessage() {
        const input = document.getElementById('chat-input');
        const message = input.value.trim();
        
        if (!message) return;

        // Display user message
        this.displayMessage(message, 'user');
        input.value = '';
        this.updateCharacterCount();
        this.autoResizeTextarea();

        // Show typing indicator
        this.showTypingIndicator();

        try {
            if (this.socket && this.socket.connected) {
                // Send via Socket.IO for real-time response
                this.socket.emit('chat-message', {
                    message,
                    conversationId: this.currentConversationId,
                    settings: this.getUserSettings()
                });
            } else {
                // Fallback to HTTP API
                await this.sendMessageHTTP(message);
            }
        } catch (error) {
            console.error('Error sending message:', error);
            this.showToast('Failed to send message. Please try again.', 'error');
            this.hideTypingIndicator();
        }
    }

    async sendMessageHTTP(message) {
        const token = localStorage.getItem('token');
        
        const response = await fetch('/api/chat/message', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                message,
                conversationId: this.currentConversationId,
                settings: this.getUserSettings()
            })
        });

        if (!response.ok) {
            throw new Error('Failed to send message');
        }

        const data = await response.json();
        this.displayMessage(data.response, 'ai');
        this.hideTypingIndicator();
        
        if (data.conversationId) {
            this.currentConversationId = data.conversationId;
        }
    }

    sendStarterMessage(message) {
        document.getElementById('chat-input').value = message;
        this.sendMessage();
    }

    displayMessage(content, sender) {
        const messagesContainer = document.getElementById('chat-messages');
        const messageElement = document.createElement('div');
        messageElement.className = `message ${sender}`;
        
        const now = new Date();
        const timeString = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        
        messageElement.innerHTML = `
            <div class="message-avatar">
                <i class="fas fa-${sender === 'ai' ? 'robot' : 'user'}"></i>
            </div>
            <div class="message-content">
                <div class="message-text">
                    ${this.formatMessage(content)}
                </div>
                <div class="message-time">${timeString}</div>
            </div>
        `;
        
        messagesContainer.appendChild(messageElement);
        this.scrollToBottom();
    }

    formatMessage(content) {
        // Convert markdown-like formatting to HTML
        return content
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/\*(.*?)\*/g, '<em>$1</em>')
            .replace(/`(.*?)`/g, '<code>$1</code>')
            .replace(/\n/g, '<br>');
    }

    showTypingIndicator() {
        const messagesContainer = document.getElementById('chat-messages');
        
        // Remove existing typing indicator
        const existing = messagesContainer.querySelector('.typing-indicator');
        if (existing) {
            existing.remove();
        }
        
        const typingElement = document.createElement('div');
        typingElement.className = 'typing-indicator';
        typingElement.innerHTML = `
            <div class="message-avatar">
                <i class="fas fa-robot"></i>
            </div>
            <div class="typing-dots">
                <div class="typing-dot"></div>
                <div class="typing-dot"></div>
                <div class="typing-dot"></div>
            </div>
        `;
        
        messagesContainer.appendChild(typingElement);
        this.scrollToBottom();
    }

    hideTypingIndicator() {
        const typingIndicator = document.querySelector('.typing-indicator');
        if (typingIndicator) {
            typingIndicator.remove();
        }
    }

    scrollToBottom() {
        const messagesContainer = document.getElementById('chat-messages');
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }

    updateCharacterCount() {
        const input = document.getElementById('chat-input');
        const counter = document.getElementById('char-count');
        counter.textContent = input.value.length;
        
        // Update send button state
        const sendBtn = document.getElementById('send-btn');
        sendBtn.disabled = input.value.trim().length === 0;
    }

    autoResizeTextarea() {
        const textarea = document.getElementById('chat-input');
        textarea.style.height = 'auto';
        textarea.style.height = Math.min(textarea.scrollHeight, 120) + 'px';
    }

    async loadChatHistory() {
        try {
            const token = localStorage.getItem('token');
            const response = await fetch('/api/chat/history', {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (response.ok) {
                const conversations = await response.json();
                this.renderChatHistory(conversations);
            }
        } catch (error) {
            console.error('Error loading chat history:', error);
        }
    }

    renderChatHistory(conversations) {
        const historyContainer = document.getElementById('chat-history');
        
        if (conversations.length === 0) {
            historyContainer.innerHTML = '<p class="empty-history">No previous conversations</p>';
            return;
        }

        historyContainer.innerHTML = conversations.map(conv => `
            <div class="history-item" onclick="chatPage.loadConversation('${conv._id}')">
                <div class="history-title">${conv.title || 'Untitled Conversation'}</div>
                <div class="history-time">${new Date(conv.updatedAt).toLocaleDateString()}</div>
            </div>
        `).join('');
    }

    async loadConversation(conversationId) {
        try {
            const token = localStorage.getItem('token');
            const response = await fetch(`/api/chat/conversation/${conversationId}`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (response.ok) {
                const conversation = await response.json();
                this.currentConversationId = conversationId;
                this.renderConversation(conversation);
            }
        } catch (error) {
            console.error('Error loading conversation:', error);
            this.showToast('Failed to load conversation', 'error');
        }
    }

    renderConversation(conversation) {
        const messagesContainer = document.getElementById('chat-messages');
        messagesContainer.innerHTML = '';
        
        conversation.messages.forEach(msg => {
            this.displayMessage(msg.content, msg.sender);
        });
    }

    async clearChatHistory() {
        if (!confirm('Are you sure you want to clear all chat history? This cannot be undone.')) {
            return;
        }

        try {
            const token = localStorage.getItem('token');
            const response = await fetch('/api/chat/clear', {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (response.ok) {
                document.getElementById('chat-messages').innerHTML = `
                    <div class="message ai welcome">
                        <div class="message-avatar">
                            <i class="fas fa-robot"></i>
                        </div>
                        <div class="message-content">
                            <div class="message-text">
                                <p>Hello! I'm your AI English tutor. How can I help you today?</p>
                            </div>
                            <div class="message-time">Just now</div>
                        </div>
                    </div>
                `;
                this.currentConversationId = null;
                this.loadChatHistory();
                this.showToast('Chat history cleared', 'success');
            }
        } catch (error) {
            console.error('Error clearing chat history:', error);
            this.showToast('Failed to clear chat history', 'error');
        }
    }

    getUserSettings() {
        return {
            difficultyLevel: document.getElementById('difficulty-level').value,
            focusArea: document.getElementById('focus-area').value
        };
    }

    async updateUserSettings(key, value) {
        try {
            const token = localStorage.getItem('token');
            await fetch('/api/user/settings', {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ [key]: value })
            });
        } catch (error) {
            console.error('Error updating settings:', error);
        }
    }

    async loadUserSettings() {
        try {
            const token = localStorage.getItem('token');
            const response = await fetch('/api/user/profile', {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (response.ok) {
                const user = await response.json();
                if (user.preferences) {
                    document.getElementById('difficulty-level').value = user.preferences.difficultyLevel || 'intermediate';
                    document.getElementById('focus-area').value = user.preferences.focusArea || 'general';
                }
            }
        } catch (error) {
            console.error('Error loading user settings:', error);
        }
    }

    // Voice Recording Methods
    openVoiceModal() {
        document.getElementById('voice-modal').style.display = 'block';
        this.setupVoiceRecording();
    }

    closeVoiceModal() {
        document.getElementById('voice-modal').style.display = 'none';
        if (this.isRecording) {
            this.stopRecording();
        }
    }

    async setupVoiceRecording() {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            this.mediaRecorder = new MediaRecorder(stream);
            
            this.mediaRecorder.ondataavailable = (event) => {
                if (event.data.size > 0) {
                    this.recordedChunks.push(event.data);
                }
            };

            this.mediaRecorder.onstop = () => {
                const blob = new Blob(this.recordedChunks, { type: 'audio/webm' });
                this.showRecordingPreview(blob);
                this.recordedChunks = [];
            };

            document.getElementById('start-recording').addEventListener('click', () => {
                this.startRecording();
            });

            document.getElementById('stop-recording').addEventListener('click', () => {
                this.stopRecording();
            });

        } catch (error) {
            console.error('Error setting up voice recording:', error);
            this.showToast('Microphone access denied or not available', 'error');
            this.closeVoiceModal();
        }
    }

    startRecording() {
        this.mediaRecorder.start();
        this.isRecording = true;
        
        document.getElementById('recording-status').classList.add('recording');
        document.getElementById('recording-status').innerHTML = `
            <i class="fas fa-microphone"></i>
            <span>Recording... Click stop when done</span>
        `;
        
        document.getElementById('start-recording').classList.add('hidden');
        document.getElementById('stop-recording').classList.remove('hidden');
    }

    stopRecording() {
        this.mediaRecorder.stop();
        this.isRecording = false;
        
        document.getElementById('recording-status').classList.remove('recording');
        document.getElementById('start-recording').classList.remove('hidden');
        document.getElementById('stop-recording').classList.add('hidden');
    }

    showRecordingPreview(blob) {
        const audioUrl = URL.createObjectURL(blob);
        document.getElementById('audio-preview').src = audioUrl;
        document.getElementById('recording-preview').classList.remove('hidden');
        
        // Store blob for sending
        this.currentRecording = blob;
    }

    async sendVoiceMessage() {
        if (!this.currentRecording) return;

        try {
            const formData = new FormData();
            formData.append('audio', this.currentRecording, 'voice-message.webm');
            
            const token = localStorage.getItem('token');
            const response = await fetch('/api/chat/voice', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`
                },
                body: formData
            });

            if (response.ok) {
                const data = await response.json();
                this.displayMessage(data.transcription, 'user');
                this.closeVoiceModal();
                
                // Send transcribed message to AI
                if (data.transcription) {
                    this.showTypingIndicator();
                    await this.sendMessageHTTP(data.transcription);
                }
            } else {
                throw new Error('Failed to process voice message');
            }
        } catch (error) {
            console.error('Error sending voice message:', error);
            this.showToast('Failed to process voice message', 'error');
        }
    }

    retryRecording() {
        document.getElementById('recording-preview').classList.add('hidden');
        this.currentRecording = null;
    }

    exportChat() {
        const messages = Array.from(document.querySelectorAll('.message')).map(msg => {
            const sender = msg.classList.contains('ai') ? 'AI Tutor' : 'You';
            const content = msg.querySelector('.message-text').textContent;
            const time = msg.querySelector('.message-time').textContent;
            return `[${time}] ${sender}: ${content}`;
        }).join('\n\n');

        const blob = new Blob([messages], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `chat-export-${new Date().toISOString().split('T')[0]}.txt`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        this.showToast('Chat exported successfully', 'success');
    }

    showToast(message, type = 'info') {
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.innerHTML = `
            <div class="toast-content">
                <i class="fas fa-${type === 'error' ? 'exclamation-circle' : type === 'success' ? 'check-circle' : type === 'warning' ? 'exclamation-triangle' : 'info-circle'}"></i>
                <span>${message}</span>
            </div>
            <button class="toast-close" onclick="this.parentElement.remove()">
                <i class="fas fa-times"></i>
            </button>
        `;

        const container = document.getElementById('toast-container');
        container.appendChild(toast);

        setTimeout(() => {
            if (toast.parentElement) {
                toast.remove();
            }
        }, 5000);
    }
}

// Global functions
function logout() {
    localStorage.removeItem('token');
    window.location.href = '/login';
}

function closeVoiceModal() {
    if (window.chatPage) {
        window.chatPage.closeVoiceModal();
    }
}

function retryRecording() {
    if (window.chatPage) {
        window.chatPage.retryRecording();
    }
}

function sendVoiceMessage() {
    if (window.chatPage) {
        window.chatPage.sendVoiceMessage();
    }
}

// Initialize chat page when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.chatPage = new ChatPage();
});
