# **App Name**: RFID Inventory Tracker

## Core Features:

- RFID Scan and Data Capture: Capture RFID UID, Time In (first tap), and Time Out (second tap) using an Arduino Uno with an MFRC522 RFID sensor.
- Real-time Serial Communication: Transmit RFID data from Arduino to web app via serial communication; notify web app of 'System Online' status on Arduino startup.
- Web Dashboard UI: Display RFID data (UID, Time In, Time Out, Time Taken) in a sortable/searchable table. Include a system status indicator and total active items counter.
- Data Storage: Store RFID activity logs, as transmitted, in a database on the server side.
- System Status Monitoring: Monitor Arduino connection status, updating the UI to reflect 'System Online' or 'Offline'.

## Style Guidelines:

- Primary color: Navy blue (#3B5998) to represent stability and technology, echoing the industrial setting of inventory management.
- Background color: Light gray (#F0F2F5) to provide a clean and neutral backdrop.
- Accent color: Electric blue (#7DF9FF) to highlight active elements and status indicators, providing clear visual cues.
- Font: 'Inter', a grotesque-style sans-serif with a modern, machined, objective, neutral look; for both headlines and body text.
- Use simple, clear icons from a library like FontAwesome to represent inventory status, connection status, and search/filter actions.
- Employ a card-based layout for inventory items in the dashboard for a clean and organized presentation. Use a fixed header for system status.
- Subtle animations for updating data entries in the dashboard and transitioning system status, to provide clear feedback to the user.