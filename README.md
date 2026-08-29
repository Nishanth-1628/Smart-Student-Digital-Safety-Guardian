🛡️ Smart Student Digital Safety Guardian
A Browser-Based Digital Safety & Cyber Awareness Platform for Students








Smart Student Digital Safety Guardian is an interactive browser-based educational platform designed to help students develop safer digital habits through password-strength analysis, phishing awareness exercises, screen-time tracking, incident reporting, and practical cybersecurity guidance.

📌 Overview   

Students spend a significant amount of time online for education, communication, entertainment, and social interaction. This creates exposure to common digital threats such as:

Weak passwords
Phishing messages
Suspicious online contacts
Cyberbullying
Excessive screen time
Unsafe digital behavior

The Smart Student Digital Safety Guardian brings several digital-safety learning tools together in one simple Guardian Console.

Rather than functioning as a surveillance or moderation system, the project is designed as an educational and self-awareness tool that allows students to practice safer online behavior.

All application data is stored locally in the browser using localStorage; the current implementation does not send student data to a remote server.

🎯 Objectives

The main objectives of the project are to:

Improve student awareness of cybersecurity threats
Teach students how to identify phishing attempts
Encourage stronger password practices
Promote healthier digital habits
Provide a simple mechanism for recording safety incidents
Make cybersecurity education interactive
Keep the prototype privacy-conscious by storing data locally
✨ Key Features
🛡️ 1. Guardian Dashboard

The dashboard provides a centralized overview of the student's digital-safety activity.

It includes:

Safety score
Recent activity
Achievement badges
Safety briefings
Overall activity summary

The dashboard combines information from the different safety modules into a single interface.

🔐 2. Password Safety Scanner

The Password Scan module evaluates password strength using transparent heuristic checks.

It considers factors such as:

Password length
Character variety
Common-password patterns
Strength requirements

The interface provides a live checklist so users can understand why a password is considered weak or strong.

It also maintains a local scan history.

Example Evaluation
Password Input
      │
      ▼
┌───────────────────────┐
│ Password Strength     │
│ Analysis              │
└───────────┬───────────┘
            │
     ┌──────┼──────┐
     ▼      ▼      ▼
  Length  Variety  Common
   Check   Check   Password
     │      │      │
     └──────┼──────┘
            ▼
      Strength Result

Security note: The current password scanner is an educational heuristic checker. It should not be treated as a production password-security service.

🎣 3. Phishing Awareness Drill

The Phishing Drill provides realistic message scenarios where students decide whether a message is:

✅ Safe
⚠️ Suspicious

After the user makes a choice, the application provides an explanation.

The current implementation contains five phishing-awareness scenarios.

Learning Workflow
Message Scenario
       │
       ▼
Analyze Message
       │
       ▼
Safe or Suspicious?
       │
       ▼
Explanation
       │
       ▼
Cybersecurity Learning

This helps students recognize warning signs such as suspicious requests, unexpected links, and social-engineering patterns.

📱 4. Screen Balance

The Screen Balance module helps students understand how they spend their daily screen time.

Users can record hours spent on different activities and view a visual breakdown against a healthy-range reference point.

Example activities can include:

Education
Social media
Entertainment
Communication
Other activities

The purpose is digital self-awareness, not surveillance.

🚨 5. Incident Reporting

Students can use the Report Incident feature to record safety concerns such as:

Cyberbullying
Suspicious messages
Unknown contacts
Other digital-safety incidents

The application provides a simulated review status for submitted incidents.

The project also reminds students that serious real-world incidents should be reported to a trusted adult, teacher, parent, or appropriate authority.

📚 6. Digital Safety Field Guide

The Field Guide provides a collection of short and practical cybersecurity tips.

Students can browse and filter safety information to learn about:

Password security
Phishing
Online communication
Privacy
Safe digital behavior
Cybersecurity awareness

This turns the platform from a simple dashboard into an interactive learning resource.

🏆 7. Safety Score & Badges

The Guardian Dashboard presents a safety score derived from the user's activity across the available safety modules.

The platform also provides badges to encourage students to practice positive digital-safety habits.

This introduces a lightweight gamification element to cybersecurity education.

💾 8. Privacy-Focused Local Storage

The application is designed to work without a backend server.

Data is persisted using the browser's:

localStorage

The repository uses a dedicated GuardianBackend abstraction so the frontend does not directly interact with localStorage.

Architecture
┌────────────────────────────┐
│        Frontend UI         │
│         app.js             │
└──────────────┬─────────────┘
               │
               ▼
┌────────────────────────────┐
│      GuardianBackend       │
│       backend.js           │
└──────────────┬─────────────┘
               │
               ▼
┌────────────────────────────┐
│       Browser Storage      │
│        localStorage        │
└────────────────────────────┘

This architecture also makes it easier to replace the local storage layer with a real backend in the future.

🧩 Core Modules
Module	Purpose
🛡️ Dashboard	Displays overall digital-safety activity
🔐 Password Scanner	Evaluates password strength
🎣 Phishing Drill	Teaches phishing recognition
📱 Screen Balance	Tracks daily digital activity
🚨 Incident Report	Records digital-safety concerns
📚 Field Guide	Provides practical safety guidance
🏆 Safety Score	Summarizes user activity
💾 Guardian Backend	Handles local persistence
🔄 System Workflow
                    START
                      │
                      ▼
              Open Guardian Console
                      │
                      ▼
             ┌─────────────────┐
             │    Dashboard    │
             └────────┬────────┘
                      │
          ┌───────────┼───────────┐
          │           │           │
          ▼           ▼           ▼
     Password      Phishing    Screen
       Scan          Drill     Balance
          │           │           │
          └───────────┼───────────┘
                      │
                      ▼
              Incident Reporting
                      │
                      ▼
                 Field Guide
                      │
                      ▼
              Activity Summary
                      │
                      ▼
               Safety Score
                      │
                      ▼
             Local Browser Data
🏗️ Architecture

The project follows a simple client-side architecture:

                  ┌───────────────────┐
                  │     index.html    │
                  │   Application UI  │
                  └─────────┬─────────┘
                            │
                            ▼
                  ┌───────────────────┐
                  │      app.js       │
                  │ Frontend Control  │
                  └─────────┬─────────┘
                            │
                            ▼
                  ┌───────────────────┐
                  │   backend.js      │
                  │ GuardianBackend   │
                  └─────────┬─────────┘
                            │
                            ▼
                  ┌───────────────────┐
                  │    localStorage   │
                  │   Local Database  │
                  └───────────────────┘

The repository separates the frontend controller from the persistence layer, which makes future backend integration easier.

🛠️ Technology Stack
Frontend
HTML5
CSS3
JavaScript
Browser Technologies
JavaScript ES features
localStorage
Promise-based asynchronous functions
DOM manipulation
Architecture
Client-side application
Modular JavaScript
Simulated backend abstraction
Local data persistence

The current repository explicitly uses plain HTML, CSS, and JavaScript without a framework, build step, or server.

📂 Project Structure
Smart-Student-Digital-Safety-Guardian/
│
├── index.html
│
├── css/
│   └── style.css
│
├── js/
│   ├── backend.js
│   └── app.js
│
└── README.md
File Responsibilities

index.html

Contains the application shell and different views, including the dashboard and safety-learning modules.

css/style.css

Contains the visual design system and styling for the Guardian Console.

js/backend.js

Provides the simulated backend layer, data model, asynchronous API-style functions, and local storage persistence.

js/app.js

Controls the frontend, renders views, handles user interaction, and communicates with backend.js.

🚀 Getting Started
Prerequisites

No special software installation is required.

You need:

A modern web browser
The project source code

The application does not currently require:

Node.js
Database
Backend server
Framework
Build tools




📥 Installation
1. Clone the Repository
git clone https://github.com/Nishanth-1628/Smart-Student-Digital-Safety-Guardian.git
2. Navigate to the Project
cd Smart-Student-Digital-Safety-Guardian
3. Open the Application

Simply open:

index.html

in a modern web browser.

🌐 Optional Local Server

If your browser restricts certain features when opening an HTML file directly, run a simple local server.

Python
python3 -m http.server 8000

Then open:

http://localhost:8000

This is also the approach documented by the repository.

🌐 Live Demo

Experience the project online:

👉 Smart Student Digital Safety Guardian
🎓 Target Users

The platform is primarily designed for:

👨‍🎓 School students
🎓 College students
👨‍🏫 Teachers and educators
👨‍👩‍👧 Parents and guardians
🏫 Educational institutions
🛡️ Cybersecurity awareness programs
🌍 Real-World Applications

The concept can be adapted for:

🏫 Educational Institutions

Provide students with a centralized digital-safety learning platform.

👨‍🏫 Cybersecurity Education

Use phishing drills and password exercises as classroom activities.

👨‍👩‍👧 Parent Awareness

Help parents introduce children to responsible digital behavior.

🛡️ Digital Safety Programs

Use the Field Guide and interactive exercises for cybersecurity awareness campaigns.

🔮 Future Enhancements

The current browser-based prototype can be expanded into a full-stack digital-safety platform.

🔐 Secure Authentication

Future versions could include:

User accounts
Secure authentication
Student profiles
Parent accounts
Teacher accounts
Role-based access control
☁️ Cloud Backend

Replace local browser storage with:

REST API
Secure database
Cloud storage
User synchronization
Cross-device access

The existing GuardianBackend abstraction provides a natural place to introduce this change.

🤖 AI-Powered Threat Detection

Future versions could use AI to identify:

Suspicious messages
Phishing emails
Scam patterns
Cyberbullying language
Malicious links
Social-engineering attempts
📊 Advanced Analytics

Add:

Digital-safety progress reports
Weekly/monthly safety trends
Personalized recommendations
Risk dashboards
Learning progress
Parent/teacher reports
📱 Mobile Application

The platform could be extended into:

Android application
iOS application
Progressive Web App
🔔 Smart Notifications

Future versions could provide alerts for:

Repeated phishing mistakes
Weak password practices
Reported incidents
Safety-learning reminders
Excessive screen-time patterns
🔒 Privacy & Security

Privacy is an important design consideration for a student-focused platform.

The current application stores its data locally in the browser rather than transmitting it to a remote server. The repository notes that data is stored under the guardianConsoleDB_v1 local-storage key.

Users can also reset their locally stored application data through the available reset functionality.

Important

This project is an educational digital-safety tool, not a professional monitoring or moderation service.

It does not replace:

Parents
Teachers
School authorities
Cybercrime reporting channels
Professional cybersecurity services

For serious incidents, users should seek help from a trusted adult or appropriate authority.

⚠️ Limitations

The current implementation is intentionally lightweight.

Current limitations include:
Data is stored only in the browser.
There is no remote database.
There is no production authentication system.
Password analysis uses heuristics rather than advanced password-security infrastructure.
Phishing scenarios are predefined.
Incident review status is simulated.
The system is designed for education and awareness rather than real-time monitoring.

These limitations make the project suitable as a student cybersecurity-awareness prototype, while also leaving clear opportunities for future development.

💡 Why This Project?

The project addresses an important problem: students need practical cybersecurity knowledge, not just theoretical information.

Instead of presenting cybersecurity as a collection of instructions, the platform encourages users to learn by doing:

Learn
  ↓
Practice
  ↓
Make Decisions
  ↓
Receive Feedback
  ↓
Improve Digital Habits

This makes cybersecurity awareness more interactive and accessible.

📈 Project Impact

The platform brings multiple digital-safety concepts together:

       PASSWORD SAFETY
              │
              ▼
       PHISHING AWARENESS
              │
              ▼
        SCREEN BALANCE
              │
              ▼
       INCIDENT REPORTING
              │
              ▼
         SAFETY GUIDE
              │
              ▼
       OVERALL SAFETY SCORE

The result is a single educational environment where students can practice essential digital-safety skills.

👨‍💻 Developer
Nishanth S

B.Tech — Computer Science and Business Systems

V.S.B. Engineering College, Karur

GitHub: Nishanth-1628

🤝 Contributing

Contributions and improvements are welcome.

Contribution Workflow
git clone https://github.com/Nishanth-1628/Smart-Student-Digital-Safety-Guardian.git

cd Smart-Student-Digital-Safety-Guardian

git checkout -b feature/your-feature

git add .

git commit -m "Add your feature"

git push origin feature/your-feature

Then create a Pull Request on GitHub.

⭐ Support the Project

If you find this project useful:

⭐ Star the repository
🍴 Fork the repository
🐛 Report bugs
💡 Suggest improvements
🤝 Contribute new features
📜 License

This project is available under the MIT License.

See the LICENSE file for details.

🛡️ Smart Student Digital Safety Guardian
Learn Safe. Think Smart. Stay Protected.

An educational platform designed to help students build stronger digital-safety habits through interactive cybersecurity exercises, practical guidance, and personal safety awareness.
