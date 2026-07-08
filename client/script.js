// client/script.js
const socket = io("http://localhost:5000");

// State Detection Variables
const isAgentDashboard = document.getElementById("ticket-list") !== null;

let currentUsername = isAgentDashboard ? "Support Agent" : "";
let currentRoom = "";
let currentSubject = "";
let selectedTicketId = null;
let typingTimeout = null;

// --- DOM References ---
const themeToggleBtn = document.getElementById("theme-toggle-btn");
const messageContainer = document.getElementById("message-container");
const messageInput = document.getElementById("message-input");
const sendBtn = document.getElementById("send-btn");
const fileInput = document.getElementById("file-input");
const typingIndicator = document.getElementById("typing-indicator");
const emojiBtn = document.getElementById("emoji-btn");
const emojiDropdown = document.getElementById("emoji-dropdown");

// Customer Specific Elements
const joinContainer = document.getElementById("join-container");
const usernameInput = document.getElementById("username-input");
const emailInput = document.getElementById("email-input");
const subjectInput = document.getElementById("subject-input");
const roomInput = document.getElementById("room-input");
const joinBtn = document.getElementById("join-btn");

// Agent Specific Elements
const ticketListContainer = document.getElementById("ticket-list");
const agentPlaceholder = document.getElementById("agent-placeholder");
const chatWindow = document.getElementById("chat-window");
const roomTitle = document.getElementById("room-title");
const subjectDisplay = document.getElementById("subject-display");

// --- 1. Global Setup (Theme & Emojis) ---
if (themeToggleBtn) {
    themeToggleBtn.addEventListener("click", () => {
        if (document.body.classList.contains("light-theme")) {
            document.body.classList.replace("light-theme", "dark-theme");
            themeToggleBtn.innerText = "☀️ Light Mode";
        } else {
            document.body.classList.replace("dark-theme", "light-theme");
            themeToggleBtn.innerText = "🌙 Dark Mode";
        }
    });
}

if (emojiBtn) emojiBtn.addEventListener("click", () => emojiDropdown.classList.toggle("hidden"));
if (emojiDropdown) {
    emojiDropdown.addEventListener("click", (e) => {
        if (e.target.tagName === "SPAN") {
            messageInput.value += e.target.innerText;
            emojiDropdown.classList.add("hidden");
            messageInput.focus();
        }
    });
}

// --- 2. Customer Workflow ---
if (!isAgentDashboard && joinBtn) {
    joinBtn.addEventListener("click", () => {
        currentUsername = usernameInput.value.trim();
        currentSubject = subjectInput.value.trim();
        currentRoom = roomInput.value;

        if (!currentUsername || !emailInput.value.trim() || !currentSubject) {
            alert("Please fill in all required fields (*).");
            return;
        }

        // Emit new ticket payload to database backend
        const ticketPayload = {
            id: "_" + Math.random().toString(36).substr(2, 9),
            username: currentUsername,
            email: emailInput.value.trim(),
            subject: currentSubject,
            room: currentRoom,
            time: getCurrentTime()
        };

        socket.emit("create_ticket", ticketPayload);

        // Transition viewport to conversation window
        roomTitle.innerText = `Department: ${currentRoom}`;
        subjectDisplay.innerText = `Subject: ${currentSubject}`;
        joinContainer.classList.add("hidden");
        chatWindow.classList.remove("hidden");
    });
}

// --- 3. Agent Dashboard Workflow ---
if (isAgentDashboard) {
    // Listen for real-time ticket database mutations
    socket.on("update_ticket_queue", (tickets) => {
        ticketListContainer.innerHTML = "";
        if (tickets.length === 0) {
            ticketListContainer.innerHTML = `<p style="font-size:12px;color:var(--text-muted);text-align:center;padding:20px;">No open tickets.</p>`;
            return;
        }

        tickets.forEach(ticket => {
            const card = document.createElement("div");
            card.className = `ticket-card ${selectedTicketId === ticket.id ? 'active' : ''}`;
            card.innerHTML = `
                <h4>${ticket.subject}</h4>
                <p>Client: ${ticket.username}</p>
                <span class="ticket-badge">${ticket.room}</span>
            `;
            card.addEventListener("click", () => loadTicketConversation(ticket));
            ticketListContainer.appendChild(card);
        });
    });
}

function loadTicketConversation(ticket) {
    selectedTicketId = ticket.id;
    currentRoom = ticket.room;
    
    // Highlight active card
    document.querySelectorAll(".ticket-card").forEach(c => c.classList.remove("active"));
    
    agentPlaceholder.classList.add("hidden");
    chatWindow.classList.remove("hidden");
    
    roomTitle.innerText = `Assigned Room: ${ticket.room}`;
    subjectDisplay.innerText = `Client: ${ticket.username} (${ticket.email})`;
    
    // Join socket room channel to capture live messages
    socket.emit("join_room", currentRoom);
    
    // Request full message history log from server database
    socket.emit("get_history", currentRoom);
}

// Pre-load message history logs cleanly on request
socket.on("load_history", (history) => {
    messageContainer.innerHTML = "";
    history.forEach(msg => {
        const side = msg.author === currentUsername ? "sent" : "received";
        appendMessage(msg, side);
    });
});

// --- 4. Core Messaging System ---
const sendMessage = () => {
    const text = messageInput.value.trim();
    if (!text) return;

    const payload = {
        room: currentRoom,
        author: isAgentDashboard ? "Support Agent" : currentUsername,
        type: "text",
        message: text,
        time: getCurrentTime()
    };

    socket.emit("send_message", payload);
    appendMessage(payload, "sent");
    messageInput.value = "";
    socket.emit("stop_typing", currentRoom);
};

if (sendBtn) sendBtn.addEventListener("click", sendMessage);
if (messageInput) {
    messageInput.addEventListener("keypress", (e) => { if (e.key === "Enter") sendMessage(); });
    messageInput.addEventListener("input", () => {
        socket.emit("typing", currentRoom);
        clearTimeout(typingTimeout);
        typingTimeout = setTimeout(() => socket.emit("stop_typing", currentRoom), 1500);
    });
}

// File uploads
if (fileInput) {
    fileInput.addEventListener("change", (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => {
            const payload = {
                room: currentRoom,
                author: isAgentDashboard ? "Support Agent" : currentUsername,
                type: "file",
                fileData: reader.result,
                fileName: file.name,
                fileType: file.type,
                time: getCurrentTime()
            };
            socket.emit("send_message", payload);
            appendMessage(payload, "sent");
        };
    });
}

// --- 5. Shared UI Rendering Mechanics ---
function appendMessage(data, type) {
    const msgDiv = document.createElement("div");
    msgDiv.className = `message ${type}`;

    const label = type === 'sent' ? 'You' : data.author;
    const meta = `<span class="meta">${label} • ${data.time}</span>`;
    const receipt = type === 'sent' ? `<span class="receipt-stamp">✓✓</span>` : "";

    if (data.type === "text") {
        msgDiv.innerHTML = `${meta}<p>${data.message}${receipt}</p>`;
    } else if (data.type === "file") {
        if (data.fileType.startsWith("image/")) {
            msgDiv.innerHTML = `${meta}<img src="${data.fileData}" alt="upload" />${receipt}`;
        } else {
            msgDiv.innerHTML = `${meta}<p>📁 <a href="${data.fileData}" download="${data.fileName}" style="color:inherit;">${data.fileName}</a>${receipt}</p>`;
        }
    }

    messageContainer.appendChild(msgDiv);
    messageContainer.scrollTop = messageContainer.scrollHeight;
}

// Live sync pipes
socket.on("receive_message", (data) => appendMessage(data, "received"));
socket.on("display_typing", () => typingIndicator.classList.remove("hidden"));
socket.on("hide_typing", () => typingIndicator.classList.add("hidden"));

function getCurrentTime() {
    return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}