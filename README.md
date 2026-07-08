# Enterprise Helpdesk & Customer Support Desk System

### Intern Information
* **Intern ID:** [YOUR_INTERN_ID_HERE]
* **Full Name:** [YOUR_FULL_NAME_HERE]
* **No. of Weeks:** [NUMBER_OF_WEEKS_HERE]
* **Project Name:** Enterprise Helpdesk Portal with Persistent Data Engine

---

## Project Scope & Architectural Overview
This application is a highly scalable, full-stack real-time customer service ticketing solution. It splits access workflows into a **Client Intake Chat App** and a unified multi-department **Agent Live Command Center Dashboard**. 

### Advanced Features Implemented:
* **Gateway Workspace Entry Route:** Users can seamlessly choose between loading a Customer Intake profile or opening the Support Employee Command dashboard.
* **Persistent Data Storage Engine:** All chat streams and incoming tickets are committed directly to disk as persistent document objects, allowing full history survival across server restarts.
* **Live Ticket Queue Synchronization:** Submitting an intake form instantly calculates a new ticketing object and relays it onto active support employee dashboards across separate rooms.
* **Typing Notifications & Interaction Metrics:** Native tracking loops display typing indicators and append realistic read-receipt checkmarks (`✓✓`) onto active conversation streams.
* **Dual-Theme Adaptive Design:** Clean CSS variable layout parameters enable smooth client-side theme toggling (Light Mode / Dark Mode) at a click.

---

## Technical Stack Used
* **Frontend UI Engine:** HTML5, CSS3 Custom Properties (Theme Variable Maps), Vanilla ECMAScript Core JavaScript, WebSockets-client.
* **Backend Stack Engine:** Node.js, Express Framework Runner, Socket.io Server Core Layer.
* **Data Storage Layer:** Lightweight Native JSON-Embedded Persistent Data File Store.

---

## Project Installation & Local Execution
1. Ensure **Node.js** is fully set up on your machine.
2. Open your terminal workspace inside your `server` directory and run:
   ```bash
   npm install