// server/server.js
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.static(path.join(__dirname, '../client')));

const server = http.createServer(app);
const io = new Server(server, {
    cors: { origin: "*", methods: ["GET", "POST"] }
});

// --- LIGHTWEIGHT EMBEDDED PERSISTENT STORE ENGINE ---
const DATA_DIR = path.join(__dirname, 'database');
const TICKETS_FILE = path.join(DATA_DIR, 'tickets.json');
const MESSAGES_FILE = path.join(DATA_DIR, 'messages.json');

// Ensure database directory layout exists safely
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR);
if (!fs.existsSync(TICKETS_FILE)) fs.writeFileSync(TICKETS_FILE, JSON.stringify([]));
if (!fs.existsSync(MESSAGES_FILE)) fs.writeFileSync(MESSAGES_FILE, JSON.stringify({}));

// Helper logic to grab synced data arrays instantly from file storage
function getStoredTickets() { return JSON.parse(fs.readFileSync(TICKETS_FILE, 'utf8')); }
function saveStoredTickets(data) { fs.writeFileSync(TICKETS_FILE, JSON.stringify(data, null, 2)); }
function getStoredMessages() { return JSON.parse(fs.readFileSync(MESSAGES_FILE, 'utf8')); }
function saveStoredMessages(data) { fs.writeFileSync(MESSAGES_FILE, JSON.stringify(data, null, 2)); }

// --- SOCKET ENGINE WORKSPACE LOGIC ---
io.on('connection', (socket) => {
    console.log(`Pipeline handshake established: ${socket.id}`);

    // When an agent panel connects, instantly seed their screen with all open active tickets
    socket.emit("update_ticket_queue", getStoredTickets());

    // Listener: Create Ticket Intake Form handler
    socket.on('create_ticket', (ticketData) => {
        const tickets = getStoredTickets();
        tickets.push(ticketData);
        saveStoredTickets(tickets);

        // Notify customer client room they have an active channel handle link
        socket.join(ticketData.room);

        // Push structural queue mutation alerts up to watching support agent viewports
        io.emit("update_ticket_queue", tickets);
        console.log(`New Ticket stored successfully [ID: ${ticketData.id}] for user: ${ticketData.username}`);
    });

    // Listener: Connect to a support room channel link
    socket.on('join_room', (room) => {
        socket.join(room);
        console.log(`Socket connection [ID: ${socket.id}] joined room pipeline: "${room}"`);
    });

    // Listener: Deliver Historical conversation strings out to agents on panel selection
    socket.on('get_history', (room) => {
        const messagesDb = getStoredMessages();
        const roomHistory = messagesDb[room] || [];
        socket.emit("load_history", roomHistory);
    });

    // Listener: Broadcast live message strings and append them directly to history logs
    socket.on('send_message', (data) => {
        // Save the incoming text message data payload to database storage
        const messagesDb = getStoredMessages();
        if (!messagesDb[data.room]) messagesDb[data.room] = [];
        messagesDb[data.room].push(data);
        saveStoredMessages(messagesDb);

        // Relays the payload to any other open window matching the room
        socket.to(data.room).emit('receive_message', data);
    });

    // Typing Status Monitors
    socket.on('typing', (room) => { socket.to(room).emit('display_typing'); });
    socket.on('stop_typing', (room) => { socket.to(room).emit('hide_typing'); });

    socket.on('disconnect', () => {
        console.log(`Pipeline detached for connection handle: ${socket.id}`);
    });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
    console.log(`====================================================`);
    console.log(` ENTERPRISE CUSTOMER CORE & AGENT RUNTIME STACK     `);
    console.log(` Landing Gateway Interface: http://localhost:${PORT} `);
    console.log(`====================================================`);
});