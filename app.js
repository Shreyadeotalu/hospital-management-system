// CareFlow - Main Application Controller
// Handles auth flow, navigation routing, dynamic view rendering, location search, simulated queues, billing in Rupees, and AI widget handlers.

class CareFlowApp {
  constructor() {
    this.currentUser = null;
    this.activeView = null;
    this.notifications = [];
    this.charts = {};
    
    // Pagination configurations
    this.logsPageSize = 8;
    this.logsCurrentPage = 1;
    this.historyPageSize = 5;
    this.historyCurrentPage = 1;

    this.init();
  }

  init() {
    this.bindEvents();
    this.checkSession();
    this.loadNotifications();
  }

  // Load / Save Session
  checkSession() {
    const savedUser = sessionStorage.getItem("careflow_session");
    if (savedUser) {
      this.currentUser = JSON.parse(savedUser);
      this.enterPortal();
    } else {
      this.showAuthShell();
    }
  }

  showAuthShell() {
    document.getElementById("auth-shell").style.display = "flex";
    document.getElementById("portal-shell").style.display = "none";
    document.getElementById("chatbot-wrapper").style.display = "none";
    this.currentUser = null;
    sessionStorage.removeItem("careflow_session");
  }

  enterPortal() {
    document.getElementById("auth-shell").style.display = "none";
    document.getElementById("portal-shell").style.display = "flex";
    document.getElementById("chatbot-wrapper").style.display = "block";
    
    // Update profile badge in sidebar
    document.getElementById("sidebar-user-name").textContent = this.currentUser.name;
    document.getElementById("sidebar-user-role").textContent = this.currentUser.role.toUpperCase();
    
    const avatarImg = document.getElementById("sidebar-user-avatar");
    if (this.currentUser.role === 'doctor') {
      const doc = window.HMSStore.get("doctors").find(d => d.id === this.currentUser.id);
      avatarImg.src = doc ? doc.image : "https://images.unsplash.com/photo-1537368910025-700350fe46c7?w=100&h=100&fit=crop";
    } else if (this.currentUser.role === 'admin') {
      avatarImg.src = "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=100&h=100&fit=crop";
    } else {
      avatarImg.src = "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&h=100&fit=crop"; // Patient fallback
    }

    this.renderSidebarMenu();
    
    // Navigate to default dashboard view
    const defaultView = `${this.currentUser.role}-dashboard`;
    this.switchView(defaultView);
    
    this.addNotification(`Session initialized as ${this.currentUser.role}: ${this.currentUser.name}`, "info");
    window.HMSStore.addLog(`User logged in (${this.currentUser.role})`, this.currentUser.name, "system");
  }

  // Render sidebar menu items based on role
  renderSidebarMenu() {
    const list = document.getElementById("sidebar-menu-list");
    list.innerHTML = "";
    
    const menuItems = {
      patient: [
        { view: "patient-dashboard", label: "Dashboard", icon: "layout-dashboard" },
        { view: "patient-booking", label: "Book Consultation", icon: "calendar" },
        { view: "patient-ai", label: "AI Diagnostic Tools", icon: "brain" },
        { view: "patient-history", label: "Medical Records", icon: "file-text" },
        { view: "patient-billing", label: "Billing & Invoices", icon: "credit-card" }
      ],
      doctor: [
        { view: "doctor-dashboard", label: "Doctor Dashboard", icon: "layout-dashboard" },
        { view: "doctor-consultation", label: "Consultation Room", icon: "stethoscope" }
      ],
      admin: [
        { view: "admin-dashboard", label: "Operations Hub", icon: "gauge" }
      ]
    };

    const items = menuItems[this.currentUser.role] || [];
    items.forEach(item => {
      const li = document.createElement("li");
      li.className = "sidebar-item";
      li.id = `menu-item-${item.view}`;
      li.innerHTML = `
        <a href="#" onclick="event.preventDefault(); app.switchView('${item.view}')">
          <i data-lucide="${item.icon}"></i>
          <span>${item.label}</span>
        </a>
      `;
      list.appendChild(li);
    });
    
    lucide.createIcons();
  }

  // Router View Switcher
  switchView(viewName) {
    this.activeView = viewName;
    
    // Hide all view sections
    document.querySelectorAll(".portal-view").forEach(el => el.style.display = "none");
    
    // Show requested view
    const targetSection = document.getElementById(`view-${viewName}`);
    if (targetSection) {
      targetSection.style.display = "block";
    }

    // Update active class on sidebar menu items
    document.querySelectorAll(".sidebar-item").forEach(el => el.classList.remove("active"));
    const activeMenuItem = document.getElementById(`menu-item-${viewName}`);
    if (activeMenuItem) {
      activeMenuItem.classList.add("active");
    }

    // Refresh view specific logic
    this.refreshViewData(viewName);
    
    // Recreate Lucide Icons
    lucide.createIcons();
  }

  // Refresh data based on view
  refreshViewData(viewName) {
    switch (viewName) {
      case "patient-dashboard":
        this.renderPatientDashboard();
        break;
      case "patient-booking":
        this.renderPatientBooking();
        break;
      case "patient-history":
        this.renderPatientHistory();
        break;
      case "patient-billing":
        this.renderPatientBilling();
        break;
      case "doctor-dashboard":
        this.renderDoctorDashboard();
        break;
      case "doctor-consultation":
        this.renderDoctorConsultation();
        break;
      case "admin-dashboard":
        this.renderAdminDashboard();
        break;
    }
  }

  // Event Binding
  bindEvents() {
    // Theme Toggle
    document.getElementById("theme-toggle-btn").addEventListener("click", () => {
      const html = document.documentElement;
      const currentTheme = html.getAttribute("data-theme");
      const newTheme = currentTheme === "dark" ? "light" : "dark";
      html.setAttribute("data-theme", newTheme);
      
      const themeBtnIcon = document.getElementById("theme-toggle-btn").querySelector("i");
      if (newTheme === "light") {
        themeBtnIcon.setAttribute("data-lucide", "moon");
      } else {
        themeBtnIcon.setAttribute("data-lucide", "sun");
      }
      lucide.createIcons();
    });

    // Mobile Navigation Drawer Toggle
    document.getElementById("mobile-nav-btn").addEventListener("click", () => {
      const sidebar = document.querySelector(".app-sidebar");
      sidebar.classList.toggle("open");
    });

    // Notifications Dropdown
    document.getElementById("notification-bell-btn").addEventListener("click", (e) => {
      e.stopPropagation();
      const drop = document.getElementById("notification-dropdown");
      drop.style.display = drop.style.display === "block" ? "none" : "block";
    });

    document.getElementById("btn-clear-notifications").addEventListener("click", () => {
      this.notifications = [];
      this.saveNotifications();
      this.renderNotifications();
      this.showToast("All notifications cleared", "info");
    });

    document.addEventListener("click", () => {
      document.getElementById("notification-dropdown").style.display = "none";
    });

    // Auth Role tabs change
    document.querySelectorAll(".auth-role-tab").forEach(tab => {
      tab.addEventListener("click", (e) => {
        document.querySelectorAll(".auth-role-tab").forEach(t => t.classList.remove("active"));
        tab.classList.add("active");
        
        const role = tab.getAttribute("data-role");
        const pFields = document.getElementById("patient-only-fields");
        const prompt = document.getElementById("auth-switch-prompt");
        const submitSpan = document.getElementById("auth-submit-btn").querySelector("span");
        
        // Clear inputs
        document.getElementById("auth-email").value = "";
        document.getElementById("auth-password").value = "";

        if (role === "patient") {
          document.getElementById("auth-email").value = "john@example.com";
          document.getElementById("auth-password").value = "password123";
          prompt.style.display = "block";
          pFields.style.display = "none";
          submitSpan.textContent = "Sign In";
        } else if (role === "doctor") {
          document.getElementById("auth-email").value = "carter@hospital.com";
          document.getElementById("auth-password").value = "password123";
          prompt.style.display = "none";
          pFields.style.display = "none";
          submitSpan.textContent = "Doctor Sign In";
        } else {
          document.getElementById("auth-email").value = "admin@hospital.com";
          document.getElementById("auth-password").value = "password123";
          prompt.style.display = "none";
          pFields.style.display = "none";
          submitSpan.textContent = "Admin Sign In";
        }
      });
    });

    // Toggle registration mode for patients
    document.getElementById("toggle-auth-mode").addEventListener("click", () => {
      const modeText = document.getElementById("toggle-auth-mode").textContent;
      const pFields = document.getElementById("patient-only-fields");
      const submitSpan = document.getElementById("auth-submit-btn").querySelector("span");
      const prompt = document.getElementById("auth-switch-prompt");

      if (modeText === "Sign Up") {
        pFields.style.display = "block";
        submitSpan.textContent = "Register Account";
        prompt.innerHTML = "Already have an account? <span id='toggle-auth-mode'>Sign In</span>";
        // Rebind click to the dynamic span
        this.bindAuthToggleClick();
      } else {
        pFields.style.display = "none";
        submitSpan.textContent = "Sign In";
        prompt.innerHTML = "Don't have a patient account? <span id='toggle-auth-mode'>Sign Up</span>";
        this.bindAuthToggleClick();
      }
    });

    // Auth form submit
    document.getElementById("auth-form").addEventListener("submit", () => {
      this.handleAuthSubmit();
    });

    // Logout
    document.getElementById("btn-logout").addEventListener("click", () => {
      this.addNotification("Logged out successfully", "info");
      window.HMSStore.addLog("User logged out", this.currentUser.name, "system");
      this.showAuthShell();
    });

    // Modals dismissal
    document.querySelectorAll(".cmd-close-modal").forEach(btn => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".modal-overlay").forEach(el => el.style.display = "none");
      });
    });

    // Floating Chatbot Widget toggle
    document.getElementById("chatbot-trigger-btn").addEventListener("click", () => {
      document.getElementById("chatbot-drawer").classList.add("open");
    });
    document.getElementById("chatbot-close-btn").addEventListener("click", () => {
      document.getElementById("chatbot-drawer").classList.remove("open");
    });

    // Chatbot text submit
    document.getElementById("chatbot-input-form").addEventListener("submit", (e) => {
      e.preventDefault();
      this.handleChatbotMessageSubmit();
    });

    // Patient booking dynamic doctor selection
    document.getElementById("book-specialty").addEventListener("change", (e) => {
      this.populateBookingDoctors(e.target.value);
    });

    document.getElementById("book-doctor").addEventListener("change", (e) => {
      this.populateBookingTimeslots(e.target.value);
    });

    // Patient booking form submit
    document.getElementById("booking-form").addEventListener("submit", () => {
      this.handleAppointmentBookingSubmit();
    });

    // Nearby doctors location handler
    document.getElementById("btn-find-nearby-doctors").addEventListener("click", () => {
      this.handleFindNearbyDoctors();
    });

    // AI Symptom screen open
    document.getElementById("btn-open-symptom-checker").addEventListener("click", () => {
      document.getElementById("modal-symptom-checker").style.display = "flex";
      document.getElementById("symptom-results-container").style.display = "none";
      document.getElementById("ai-symptom-input-textarea").value = "";
    });

    // Trigger AI Symptom Diagnostics check
    document.getElementById("btn-trigger-symptom-check").addEventListener("click", () => {
      this.handleAISymptomCheckSubmit();
    });

    document.getElementById("symptom-results-book-btn").addEventListener("click", () => {
      document.getElementById("modal-symptom-checker").style.display = "none";
      const spec = document.getElementById("symptom-results-specialty").textContent;
      this.switchView("patient-booking");
      document.getElementById("book-specialty").value = spec;
      this.populateBookingDoctors(spec);
    });

    // AI OCR upload click simulation
    document.getElementById("ocr-upload-box").addEventListener("click", () => {
      this.triggerPrescriptionOCR();
    });

    // AI Summarizer upload click simulation
    document.getElementById("summary-upload-box").addEventListener("click", () => {
      this.triggerReportSummarization();
    });

    // Billing pay invoice handler
    document.getElementById("btn-confirm-payment").addEventListener("click", () => {
      this.handleInvoicePaymentSubmit();
    });

    // Doctor queue handlers
    document.getElementById("btn-queue-call-next").addEventListener("click", () => {
      this.handleCallNextQueuePatient();
    });

    document.getElementById("btn-queue-complete-active").addEventListener("click", () => {
      this.handleConcludeActiveConsultation();
    });

    // Reschedule appointment handler
    document.getElementById("btn-confirm-reschedule").addEventListener("click", () => {
      this.handleAppointmentRescheduleSubmit();
    });

    // Consultation Form submit (Doctor view)
    document.getElementById("consultation-form").addEventListener("submit", () => {
      this.handleConsultationFormSubmit();
    });

    // Doctor view AI consultation drug recommender trigger
    document.getElementById("btn-trigger-ai-rec").addEventListener("click", () => {
      this.handleAIDrugRecSubmit();
    });

    // Admin register doctor Modal trigger
    document.getElementById("btn-adm-add-doctor").addEventListener("click", () => {
      document.getElementById("modal-add-doctor").style.display = "flex";
      document.getElementById("add-doctor-form").reset();
    });

    // Admin add doctor submit
    document.getElementById("add-doctor-form").addEventListener("submit", () => {
      this.handleRegisterDoctorSubmit();
    });

    // Admin tabs togglers
    document.getElementById("adm-tab-doctors").addEventListener("click", () => {
      document.getElementById("adm-tab-doctors").className = "card-title active";
      document.getElementById("adm-tab-doctors").style.borderBottom = "2px solid var(--color-brand)";
      document.getElementById("adm-tab-logs").className = "card-title";
      document.getElementById("adm-tab-logs").style.borderBottom = "none";
      
      document.getElementById("admin-doctors-container").style.display = "block";
      document.getElementById("admin-logs-container").style.display = "none";
    });

    document.getElementById("adm-tab-logs").addEventListener("click", () => {
      document.getElementById("adm-tab-logs").className = "card-title active";
      document.getElementById("adm-tab-logs").style.borderBottom = "2px solid var(--color-brand)";
      document.getElementById("adm-tab-doctors").className = "card-title";
      document.getElementById("adm-tab-doctors").style.borderBottom = "none";
      
      document.getElementById("admin-doctors-container").style.display = "none";
      document.getElementById("admin-logs-container").style.display = "block";
      this.renderAdminAuditLogs();
    });

    // Admin audit logs filter
    document.getElementById("logs-filter-search").addEventListener("input", () => {
      this.logsCurrentPage = 1;
      this.renderAdminAuditLogs();
    });

    // Admin audit logs export
    document.getElementById("btn-export-logs-csv").addEventListener("click", () => {
      this.exportAuditLogsToCSV();
    });

    // Global Search filter on dashboards
    document.getElementById("global-search-bar").addEventListener("input", (e) => {
      const q = e.target.value;
      this.handleGlobalSearchFilter(q);
    });

    // Doctor appointment search
    document.getElementById("doctor-search-appointments").addEventListener("input", () => {
      this.renderDoctorDashboard();
    });

    // Patient History Table search
    document.getElementById("history-filter-search").addEventListener("input", () => {
      this.historyCurrentPage = 1;
      this.renderPatientHistory();
    });
  }

  // Re-bind auth sub-link since we overwrite innerHTML
  bindAuthToggleClick() {
    document.getElementById("toggle-auth-mode").addEventListener("click", () => {
      const modeText = document.getElementById("toggle-auth-mode").textContent;
      const pFields = document.getElementById("patient-only-fields");
      const submitSpan = document.getElementById("auth-submit-btn").querySelector("span");
      const prompt = document.getElementById("auth-switch-prompt");

      if (modeText === "Sign Up") {
        pFields.style.display = "block";
        submitSpan.textContent = "Register Account";
        prompt.innerHTML = "Already have an account? <span id='toggle-auth-mode'>Sign In</span>";
        this.bindAuthToggleClick();
      } else {
        pFields.style.display = "none";
        submitSpan.textContent = "Sign In";
        prompt.innerHTML = "Don't have a patient account? <span id='toggle-auth-mode'>Sign Up</span>";
        this.bindAuthToggleClick();
      }
    });
  }

  // Handle Sign In / Sign Up Submits
  handleAuthSubmit() {
    const email = document.getElementById("auth-email").value.trim();
    const password = document.getElementById("auth-password").value;
    
    // Find active role
    const activeTab = document.querySelector(".auth-role-tab.active");
    const role = activeTab.getAttribute("data-role");
    
    const modeSpan = document.getElementById("auth-submit-btn").querySelector("span");
    const isRegistering = modeSpan.textContent === "Register Account";

    if (isRegistering && role === "patient") {
      const name = document.getElementById("auth-name").value.trim();
      const age = parseInt(document.getElementById("auth-age").value) || 30;
      const gender = document.getElementById("auth-gender").value;

      if (!name || !email || !password) {
        this.showToast("All fields are required for sign up", "warning");
        return;
      }

      // Check if email already registered
      const patients = window.HMSStore.get("patients");
      if (patients.some(p => p.email.toLowerCase() === email.toLowerCase())) {
        this.showToast("Email already exists. Please log in.", "danger");
        return;
      }

      const newPatient = {
        id: `pat-${Date.now()}`,
        name: name,
        email: email,
        password: password,
        age: age,
        gender: gender,
        phone: "+91 99999-88888",
        bloodGroup: "O+",
        allergies: "None",
        medicalHistory: []
      };

      patients.push(newPatient);
      window.HMSStore.set("patients", patients);
      window.HMSStore.addLog(`New patient registered: ${name}`, name, "info");
      
      this.currentUser = { id: newPatient.id, name: newPatient.name, email: newPatient.email, role: "patient" };
      sessionStorage.setItem("careflow_session", JSON.stringify(this.currentUser));
      this.showToast(`Account created successfully! Welcome, ${name}`, "success");
      this.enterPortal();
    } else {
      // Login Flow
      if (role === "admin") {
        if (email === "admin@hospital.com" && password === "password123") {
          this.currentUser = { id: "admin-1", name: "Administrator Director", email: email, role: "admin" };
          sessionStorage.setItem("careflow_session", JSON.stringify(this.currentUser));
          this.showToast("Welcome Administrator", "success");
          this.enterPortal();
        } else {
          this.showToast("Invalid admin credentials", "danger");
        }
      } else if (role === "doctor") {
        const doctors = window.HMSStore.get("doctors");
        const doc = doctors.find(d => d.email.toLowerCase() === email.toLowerCase() && d.password === password);
        if (doc) {
          this.currentUser = { id: doc.id, name: doc.name, email: doc.email, role: "doctor" };
          sessionStorage.setItem("careflow_session", JSON.stringify(this.currentUser));
          this.showToast(`Logged in successfully! Hello, ${doc.name}`, "success");
          this.enterPortal();
        } else {
          this.showToast("Invalid doctor credentials", "danger");
        }
      } else {
        const patients = window.HMSStore.get("patients");
        const pat = patients.find(p => p.email.toLowerCase() === email.toLowerCase() && p.password === password);
        if (pat) {
          this.currentUser = { id: pat.id, name: pat.name, email: pat.email, role: "patient" };
          sessionStorage.setItem("careflow_session", JSON.stringify(this.currentUser));
          this.showToast(`Welcome back, ${pat.name}!`, "success");
          this.enterPortal();
        } else {
          this.showToast("Invalid patient credentials", "danger");
        }
      }
    }
  }

  // Toast Notification System
  showToast(message, type = "info") {
    const container = document.getElementById("toast-container");
    const toast = document.createElement("div");
    toast.className = `toast ${type}`;
    
    let icon = "info";
    if (type === "success") icon = "check-circle";
    else if (type === "danger") icon = "alert-circle";
    else if (type === "warning") icon = "alert-triangle";
    
    toast.innerHTML = `
      <i data-lucide="${icon}"></i>
      <span>${message}</span>
    `;
    container.appendChild(toast);
    lucide.createIcons();
    
    setTimeout(() => {
      toast.style.animation = "toast-slide-in 0.3s reverse forwards";
      setTimeout(() => toast.remove(), 300);
    }, 4000);
  }

  // Central Notification Bell Management
  loadNotifications() {
    const list = localStorage.getItem("careflow_notifications");
    this.notifications = list ? JSON.parse(list) : [
      { text: "Welcome to CareFlow Operations Hub", time: "Just now", read: false }
    ];
    this.renderNotifications();
  }

  saveNotifications() {
    localStorage.setItem("careflow_notifications", JSON.stringify(this.notifications));
  }

  addNotification(text, type = "info") {
    this.notifications.unshift({
      text: text,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      read: false
    });
    this.saveNotifications();
    this.renderNotifications();
    this.showToast(text, type);
  }

  renderNotifications() {
    const list = document.getElementById("notification-dropdown-list");
    list.innerHTML = "";
    
    const unreadCount = this.notifications.filter(n => !n.read).length;
    const badge = document.getElementById("notification-bell-badge");
    
    if (unreadCount > 0) {
      badge.style.display = "block";
    } else {
      badge.style.display = "none";
    }

    if (this.notifications.length === 0) {
      list.innerHTML = `<div style='padding: 20px; text-align: center; font-size: 0.8rem; color: var(--text-muted);'>No new alerts</div>`;
      return;
    }

    this.notifications.forEach((item, index) => {
      const el = document.createElement("div");
      el.className = `notification-dropdown-item ${item.read ? "" : "unread"}`;
      el.innerHTML = `
        <span>${item.text}</span>
        <span class="notification-dropdown-item-time">${item.time}</span>
      `;
      el.addEventListener("click", () => {
        this.notifications[index].read = true;
        this.saveNotifications();
        this.renderNotifications();
      });
      list.appendChild(el);
    });
  }

  // ----------------------------------------------------
  // PATIENT VIEW LOGIC
  // ----------------------------------------------------
  renderPatientDashboard() {
    document.querySelectorAll(".patient-name-span").forEach(el => el.textContent = this.currentUser.name);
    
    const patients = window.HMSStore.get("patients");
    const patientData = patients.find(p => p.id === this.currentUser.id);
    
    if (patientData) {
      document.getElementById("pat-kpi-blood").textContent = patientData.bloodGroup;
    }

    // Booked Consultations count
    const appointments = window.HMSStore.get("appointments");
    const count = appointments.filter(a => a.patientId === this.currentUser.id && a.status === "Confirmed").length;
    document.getElementById("pat-kpi-apts").textContent = count;

    // Billing Outstanding Balance
    const invoices = window.HMSStore.get("invoices");
    const unpaidInvoices = invoices.filter(i => i.patientId === this.currentUser.id && i.status === "Unpaid");
    const balance = unpaidInvoices.reduce((acc, current) => acc + current.amount, 0);
    document.getElementById("pat-kpi-bills").textContent = `₹${balance.toFixed(2)}`;
    document.getElementById("pat-kpi-bills-trend").textContent = `${unpaidInvoices.length} pending invoices`;

    // Clear nearby doctors list on load (requires user action to locate)
    document.getElementById("nearby-doctors-list").innerHTML = "";
    document.getElementById("nearby-location-status").innerHTML = `
      <span style="display:flex; align-items:center; gap:5px; color:var(--text-secondary);">
        <i data-lucide="info" style="width:14px; height:14px;"></i> Use the button above to request location and find clinical units near you.
      </span>
    `;

    // Recent Records list (takes completed checkups)
    const recordsBody = document.getElementById("pat-dashboard-records-body");
    recordsBody.innerHTML = "";
    
    if (patientData && patientData.medicalHistory && patientData.medicalHistory.length > 0) {
      // Sort newest first
      const sortedHistory = [...patientData.medicalHistory].reverse().slice(0, 3);
      sortedHistory.forEach(record => {
        recordsBody.innerHTML += `
          <tr>
            <td><strong>${record.date}</strong></td>
            <td><span class="status-pill status-confirmed">${record.type}</span></td>
            <td>${record.doctor}</td>
            <td>${record.diagnosis}</td>
            <td style="max-width: 250px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${record.summary}</td>
          </tr>
        `;
      });
    } else {
      recordsBody.innerHTML = `<tr><td colspan="5" style="text-align: center; color: var(--text-muted);">No diagnostic logs recorded yet.</td></tr>`;
    }
  }

  // Geolocation Finder
  handleFindNearbyDoctors() {
    const statusText = document.getElementById("nearby-location-status");
    const listContainer = document.getElementById("nearby-doctors-list");
    const btn = document.getElementById("btn-find-nearby-doctors");

    statusText.innerHTML = `<span style="color:var(--color-brand); font-weight:600;"><span style="border: 2px solid var(--color-brand); border-top: 2px solid transparent; border-radius: 50%; width: 12px; height: 12px; animation: pulse-border 1s linear infinite; display: inline-block; margin-right: 8px;"></span> Requesting location permissions from browser...</span>`;
    listContainer.innerHTML = "";
    btn.disabled = true;

    if (!navigator.geolocation) {
      // Geolocation is not supported
      this.simulateLocationFetch(null, null, false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude;
        const lon = position.coords.longitude;
        this.simulateLocationFetch(lat, lon, true);
      },
      (error) => {
        // Location permission denied
        this.simulateLocationFetch(null, null, false);
      },
      { timeout: 5000 }
    );
  }

  simulateLocationFetch(lat, lon, success) {
    const statusText = document.getElementById("nearby-location-status");
    const listContainer = document.getElementById("nearby-doctors-list");
    const btn = document.getElementById("btn-find-nearby-doctors");
    btn.disabled = false;

    // We simulate doctors in Noida/Delhi/NCR region or close relative distance to user coords
    const mockNearby = [
      { name: "Dr. Alexander Carter", specialty: "Cardiology", dist: success ? 1.4 : 3.2, address: "CareFlow Clinic - Noida Sector 62", time: "Available: Mon, Wed, Fri" },
      { name: "Dr. Elena Rostova", specialty: "General Medicine", dist: success ? 2.8 : 5.1, address: "CareFlow Main Hospital - Indirapuram, Ghaziabad", time: "Available: Mon to Fri" },
      { name: "Dr. Sarah Jenkins", specialty: "Pediatrics", dist: success ? 4.1 : 7.5, address: "CareFlow Kids Hospital - Connaught Place, New Delhi", time: "Available: Mon, Tue, Thu" }
    ];

    if (success) {
      statusText.innerHTML = `<span style="color:var(--color-success); font-weight:600;"><i data-lucide="check-circle" style="width:14px; height:14px; vertical-align:middle; margin-right:4px;"></i> Location Detected successfully! Co-ordinates: Lat ${lat.toFixed(4)}, Lon ${lon.toFixed(4)}. Found ${mockNearby.length} clinics near you:</span>`;
      this.showToast("Location permissions verified", "success");
    } else {
      statusText.innerHTML = `<span style="color:var(--color-warning); font-weight:600;"><i data-lucide="alert-triangle" style="width:14px; height:14px; vertical-align:middle; margin-right:4px;"></i> Browser location denied/unavailable. Showing general CareFlow clinical branches in Delhi NCR:</span>`;
      this.showToast("Using default branch coordinates", "info");
    }

    mockNearby.forEach(item => {
      const card = document.createElement("div");
      card.className = "glass-panel";
      card.style.padding = "16px";
      card.style.borderLeft = "4px solid var(--color-brand)";
      card.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:8px;">
          <div>
            <strong style="display:block; font-size:0.95rem;">${item.name}</strong>
            <span style="font-size:0.78rem; color:var(--color-brand); font-weight:600;">${item.specialty}</span>
          </div>
          <span class="status-pill status-paid" style="font-size:0.7rem; font-weight:700;">${item.dist.toFixed(1)} km away</span>
        </div>
        <div style="font-size:0.8rem; color:var(--text-secondary); line-height:1.4; margin-bottom:10px;">
          <i data-lucide="map-pin" style="width:12px; height:12px; vertical-align:middle; margin-right:4px;"></i>${item.address}
        </div>
        <div style="font-size:0.75rem; color:var(--text-muted); display:flex; justify-content:space-between; align-items:center; border-top:1px solid var(--border-glass); padding-top:8px;">
          <span>${item.time}</span>
          <button class="btn btn-primary" style="padding:2px 8px; font-size:0.7rem;" onclick="app.bookNearbyReferral('${item.specialty}')">Book Slot</button>
        </div>
      `;
      listContainer.appendChild(card);
    });

    lucide.createIcons();
    window.HMSStore.addLog(`Nearby doctors located (Location Access Granted: ${success})`, this.currentUser.name, "info");
  }

  bookNearbyReferral(specialty) {
    this.switchView("patient-booking");
    document.getElementById("book-specialty").value = specialty;
    this.populateBookingDoctors(specialty);
    this.showToast(`Prefilled referral details for ${specialty}`, "info");
  }

  // Patient booking drop downs populator
  renderPatientBooking() {
    const selectDept = document.getElementById("book-specialty");
    selectDept.value = "";
    
    const selectDoc = document.getElementById("book-doctor");
    selectDoc.innerHTML = `<option value="">Select specialty first...</option>`;
    selectDoc.disabled = true;

    const selectTime = document.getElementById("book-time");
    selectTime.innerHTML = `<option value="">Select clinician first...</option>`;
    selectTime.disabled = true;

    document.getElementById("book-reason").value = "";
    document.getElementById("book-date").value = "";

    this.renderPatientBookingList();
  }

  populateBookingDoctors(specialty) {
    const selectDoc = document.getElementById("book-doctor");
    selectDoc.innerHTML = "";
    
    if (!specialty) {
      selectDoc.innerHTML = `<option value="">Select specialty first...</option>`;
      selectDoc.disabled = true;
      return;
    }

    const doctors = window.HMSStore.get("doctors");
    const deptDocs = doctors.filter(d => d.specialty === specialty);

    if (deptDocs.length === 0) {
      selectDoc.innerHTML = `<option value="">No clinician available</option>`;
      selectDoc.disabled = true;
      return;
    }

    selectDoc.innerHTML = `<option value="">Choose clinician...</option>`;
    deptDocs.forEach(d => {
      selectDoc.innerHTML += `<option value="${d.id}">${d.name}</option>`;
    });
    selectDoc.disabled = false;
  }

  populateBookingTimeslots(doctorId) {
    const selectTime = document.getElementById("book-time");
    selectTime.innerHTML = "";

    if (!doctorId) {
      selectTime.innerHTML = `<option value="">Select clinician first...</option>`;
      selectTime.disabled = true;
      return;
    }

    const doctors = window.HMSStore.get("doctors");
    const doc = doctors.find(d => d.id === doctorId);

    if (!doc || !doc.slots || doc.slots.length === 0) {
      selectTime.innerHTML = `<option value="">No slots available</option>`;
      selectTime.disabled = true;
      return;
    }

    selectTime.innerHTML = `<option value="">Select slot...</option>`;
    doc.slots.forEach(slot => {
      selectTime.innerHTML += `<option value="${slot}">${slot}</option>`;
    });
    selectTime.disabled = false;
  }

  renderPatientBookingList() {
    const container = document.getElementById("booking-list-container");
    container.innerHTML = "";

    const appointments = window.HMSStore.get("appointments");
    const myApts = appointments.filter(a => a.patientId === this.currentUser.id);

    if (myApts.length === 0) {
      container.innerHTML = `<div style="text-align:center; padding:30px; color:var(--text-muted); font-size:0.9rem;">No consultations scheduled.</div>`;
      return;
    }

    // Sort showing confirmed / upcoming first
    myApts.sort((a, b) => {
      if (a.status === "Confirmed" && b.status !== "Confirmed") return -1;
      if (a.status !== "Confirmed" && b.status === "Confirmed") return 1;
      return new Date(b.date) - new Date(a.date);
    });

    myApts.forEach(apt => {
      let statusClass = "status-confirmed";
      if (apt.status === "Completed") statusClass = "status-completed";
      else if (apt.status === "Canceled") statusClass = "status-overdue";
      else if (apt.status === "Rescheduled") statusClass = "status-unpaid";

      const card = document.createElement("div");
      card.className = "glass-panel";
      card.style.padding = "16px";
      card.style.display = "flex";
      card.style.flexDirection = "column";
      card.style.gap = "8px";

      card.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <span style="font-family:var(--font-title); font-weight:700; font-size:1.05rem;">${apt.doctorName}</span>
          <span class="status-pill ${statusClass}">${apt.status}</span>
        </div>
        <div style="font-size:0.85rem; color:var(--text-secondary); display:flex; justify-content:space-between;">
          <span>Specialty: <strong>${apt.specialty}</strong></span>
          <span>Queue No: <strong>${apt.queueNo || "N/A"}</strong></span>
        </div>
        <div style="font-size:0.85rem; color:var(--text-secondary);">
          Schedule: <strong>${apt.date}</strong> at <strong>${apt.time}</strong>
        </div>
        <div style="font-size:0.8rem; color:var(--text-muted); line-height:1.4; border-top:1px solid var(--border-glass); padding-top:6px;">
          Reason: "${apt.reason}"
        </div>
        ${apt.status === "Confirmed" ? `
          <div style="display:flex; gap:10px; margin-top:8px;">
            <button class="btn btn-danger" style="flex:1; padding:6px; font-size:0.75rem; justify-content:center;" onclick="app.cancelAppointment('${apt.id}')">Cancel Appointment</button>
          </div>
        ` : ""}
      `;
      container.appendChild(card);
    });
  }

  cancelAppointment(aptId) {
    const appointments = window.HMSStore.get("appointments");
    const apt = appointments.find(a => a.id === aptId);
    
    if (apt) {
      apt.status = "Canceled";
      
      // Remove from doctor's queue if active
      const doctors = window.HMSStore.get("doctors");
      const doc = doctors.find(d => d.id === apt.doctorId);
      if (doc && doc.queue) {
        doc.queue = doc.queue.filter(pid => pid !== apt.patientId);
        window.HMSStore.set("doctors", doctors);
      }

      window.HMSStore.set("appointments", appointments);
      this.addNotification(`Appointment with ${apt.doctorName} was successfully canceled.`, "warning");
      window.HMSStore.addLog(`Patient canceled appointment ${aptId}`, this.currentUser.name, "info");
      
      // Send mock email
      this.addNotification(`[Mock Email Sent] Cancellation notice delivered to ${this.currentUser.email}.`, "info");
      
      this.renderPatientBookingList();
    }
  }

  handleAppointmentBookingSubmit() {
    const specialty = document.getElementById("book-specialty").value;
    const docId = document.getElementById("book-doctor").value;
    const date = document.getElementById("book-date").value;
    const time = document.getElementById("book-time").value;
    const reason = document.getElementById("book-reason").value.trim();

    if (!specialty || !docId || !date || !time || !reason) {
      this.showToast("Please fill in all booking fields.", "warning");
      return;
    }

    const doctors = window.HMSStore.get("doctors");
    const doc = doctors.find(d => d.id === docId);

    const appointments = window.HMSStore.get("appointments");
    
    // Add to doctor's queue
    const queueNo = doc.queue.length + 1;
    doc.queue.push(this.currentUser.id);
    window.HMSStore.set("doctors", doctors);

    const newApt = {
      id: `apt-${Date.now()}`,
      patientId: this.currentUser.id,
      patientName: this.currentUser.name,
      doctorId: docId,
      doctorName: doc.name,
      specialty: specialty,
      date: date,
      time: time,
      reason: reason,
      status: "Confirmed",
      queueNo: queueNo
    };

    appointments.push(newApt);
    window.HMSStore.set("appointments", appointments);
    
    this.addNotification(`Consultation booked with ${doc.name} for ${date} at ${time}.`, "success");
    window.HMSStore.addLog(`Booked appointment with ${doc.name}`, this.currentUser.name, "info");
    
    // Send simulated confirmation email
    this.addNotification(`[Mock Email Sent] Confirmation details delivered to ${this.currentUser.email}.`, "info");
    
    this.renderPatientBooking();
  }

  // Patient Records Search Filter & Pagination
  renderPatientHistory() {
    const searchFilter = document.getElementById("history-filter-search").value.toLowerCase();
    const tbody = document.getElementById("patient-history-table-body");
    tbody.innerHTML = "";

    const patients = window.HMSStore.get("patients");
    const pat = patients.find(p => p.id === this.currentUser.id);

    if (!pat || !pat.medicalHistory || pat.medicalHistory.length === 0) {
      tbody.innerHTML = `<tr><td colspan="5" style="text-align: center; color: var(--text-muted);">No records found.</td></tr>`;
      document.getElementById("history-pagination-info").textContent = "Showing 0 entries";
      return;
    }

    // Filter
    const filtered = pat.medicalHistory.filter(rec => {
      return rec.diagnosis.toLowerCase().includes(searchFilter) ||
             rec.doctor.toLowerCase().includes(searchFilter) ||
             rec.treatment.toLowerCase().includes(searchFilter);
    });

    if (filtered.length === 0) {
      tbody.innerHTML = `<tr><td colspan="5" style="text-align: center; color: var(--text-muted);">No matching records found.</td></tr>`;
      document.getElementById("history-pagination-info").textContent = "Showing 0 entries";
      return;
    }

    // Sort newest first
    filtered.sort((a, b) => new Date(b.date) - new Date(a.date));

    // Paginate
    const totalEntries = filtered.length;
    const totalPages = Math.ceil(totalEntries / this.historyPageSize);
    
    if (this.historyCurrentPage > totalPages) {
      this.historyCurrentPage = totalPages;
    }
    
    const startIndex = (this.historyCurrentPage - 1) * this.historyPageSize;
    const endIndex = Math.min(startIndex + this.historyPageSize, totalEntries);
    const paginatedItems = filtered.slice(startIndex, endIndex);

    paginatedItems.forEach(rec => {
      tbody.innerHTML += `
        <tr>
          <td><strong>${rec.date}</strong></td>
          <td>${rec.doctor}</td>
          <td><span style="color:var(--color-brand); font-weight:600;">${rec.diagnosis}</span></td>
          <td>${rec.treatment}</td>
          <td style="max-width: 300px; line-height: 1.4; color: var(--text-secondary); font-size: 0.85rem;">
            ${rec.summary}
          </td>
        </tr>
      `;
    });

    document.getElementById("history-pagination-info").textContent = `Showing ${startIndex + 1}-${endIndex} of ${totalEntries} entries`;

    // Render pagination buttons states
    const wrapper = document.querySelector("#view-patient-history .pagination-buttons");
    wrapper.innerHTML = `
      <button class="btn btn-secondary" style="padding: 6px 12px;" ${this.historyCurrentPage === 1 ? "disabled" : ""} onclick="app.setHistoryPage(${this.historyCurrentPage - 1})"><i data-lucide="chevron-left"></i></button>
      <button class="btn btn-secondary" style="padding: 6px 12px;" ${this.historyCurrentPage === totalPages ? "disabled" : ""} onclick="app.setHistoryPage(${this.historyCurrentPage + 1})"><i data-lucide="chevron-right"></i></button>
    `;
    lucide.createIcons();
  }

  setHistoryPage(page) {
    this.historyCurrentPage = page;
    this.renderPatientHistory();
  }

  // Patient Billing View
  renderPatientBilling() {
    const tbody = document.getElementById("patient-billing-table-body");
    tbody.innerHTML = "";

    const invoices = window.HMSStore.get("invoices");
    const myInvoices = invoices.filter(i => i.patientId === this.currentUser.id);

    if (myInvoices.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: var(--text-muted);">No invoices found.</td></tr>`;
      return;
    }

    myInvoices.forEach(inv => {
      let statusClass = "status-paid";
      if (inv.status === "Unpaid") statusClass = "status-unpaid";
      else if (inv.status === "Overdue") statusClass = "status-overdue";

      const servicesList = inv.services.map(s => `${s.name} (₹${s.cost})`).join(", ");

      tbody.innerHTML += `
        <tr>
          <td><strong>${inv.id}</strong></td>
          <td>${inv.date}</td>
          <td style="max-width:250px; text-overflow:ellipsis; overflow:hidden;">${servicesList}</td>
          <td><strong>₹${inv.amount.toFixed(2)}</strong></td>
          <td><span class="status-pill ${statusClass}">${inv.status}</span></td>
          <td>
            ${inv.status === "Unpaid" ? `
              <button class="btn btn-primary" style="padding: 4px 10px; font-size: 0.8rem;" onclick="app.openPayInvoiceModal('${inv.id}', ${inv.amount})">
                <i data-lucide="credit-card" style="width: 14px; height: 14px;"></i> Pay Bill
              </button>
            ` : `
              <span style="font-size:0.8rem; color:var(--text-muted);">Paid via ${inv.paymentMethod}</span>
            `}
          </td>
        </tr>
      `;
    });
    lucide.createIcons();
  }

  openPayInvoiceModal(invId, amount) {
    document.getElementById("pay-inv-id").value = invId;
    document.getElementById("pay-inv-amount").textContent = `₹${amount.toFixed(2)}`;
    document.getElementById("modal-pay-invoice").style.display = "flex";
  }

  handleInvoicePaymentSubmit() {
    const invId = document.getElementById("pay-inv-id").value;
    const method = document.getElementById("payment-method-select").value;

    const invoices = window.HMSStore.get("invoices");
    const inv = invoices.find(i => i.id === invId);

    if (inv) {
      inv.status = "Paid";
      inv.paymentMethod = method;
      
      window.HMSStore.set("invoices", invoices);
      document.getElementById("modal-pay-invoice").style.display = "none";
      
      this.addNotification(`Invoice ${invId} (₹${inv.amount}) paid successfully.`, "success");
      window.HMSStore.addLog(`Paid invoice ${invId}`, this.currentUser.name, "success");

      // Send Mock payment success email
      this.addNotification(`[Mock Email Sent] Receipt for ${invId} sent to ${this.currentUser.email}`, "info");

      this.renderPatientBilling();
    }
  }

  // ----------------------------------------------------
  // DOCTOR PORTAL LOGIC
  // ----------------------------------------------------
  renderDoctorDashboard() {
    const doctorNameSpan = document.getElementById("doctor-name-span");
    const doctors = window.HMSStore.get("doctors");
    const doc = doctors.find(d => d.id === this.currentUser.id);
    
    if (doc) {
      doctorNameSpan.textContent = doc.name;
      document.getElementById("doc-kpi-queue").textContent = doc.queue.length;
      document.getElementById("doc-kpi-completed").textContent = doc.completedCount;
      document.getElementById("doc-kpi-earnings").textContent = `₹${doc.revenue.toFixed(2)}`;
    }

    // Render Active Queue Ticket
    const queueActiveTicket = document.getElementById("queue-active-ticket");
    const queueActiveName = document.getElementById("queue-active-name");
    const queueActiveId = document.getElementById("queue-active-id");

    if (doc && doc.queue.length > 0) {
      const activePatientId = doc.queue[0];
      const patients = window.HMSStore.get("patients");
      const pat = patients.find(p => p.id === activePatientId);

      queueActiveTicket.textContent = `Q-${activePatientId.substring(4, 8) || "101"}`;
      queueActiveName.textContent = pat ? pat.name : "Unknown Patient";
      queueActiveId.textContent = activePatientId;
    } else {
      queueActiveTicket.textContent = "Q-0";
      queueActiveName.textContent = "No Active Patient";
      queueActiveId.textContent = "-";
    }

    // Render Queue list Table
    const queueTbody = document.getElementById("doc-queue-table-body");
    queueTbody.innerHTML = "";

    const patients = window.HMSStore.get("patients");
    const appointments = window.HMSStore.get("appointments");

    if (doc && doc.queue && doc.queue.length > 0) {
      doc.queue.forEach((patId, index) => {
        const pat = patients.find(p => p.id === patId);
        // Find corresponding today's appointment
        const apt = appointments.find(a => a.patientId === patId && a.doctorId === this.currentUser.id && a.status === "Confirmed");
        
        let badgeClass = "badge-waiting";
        let statusText = "Waiting";
        if (index === 0) {
          badgeClass = "badge-active";
          statusText = "Active Consultation";
        }

        queueTbody.innerHTML += `
          <tr>
            <td><strong>#${index + 1}</strong></td>
            <td>
              <div style="font-weight:600;">${pat ? pat.name : patId}</div>
              <div style="font-size:0.75rem; color:var(--text-muted);">${patId}</div>
            </td>
            <td>${apt ? apt.reason : "General consultation Checkup"}</td>
            <td><span class="queue-badge ${badgeClass}">${statusText}</span></td>
          </tr>
        `;
      });
    } else {
      queueTbody.innerHTML = `<tr><td colspan="4" style="text-align: center; color: var(--text-muted); padding:20px;">No patients waiting in queue.</td></tr>`;
    }

    // Render doctor's list of scheduled appointments
    const doctorSearchQuery = document.getElementById("doctor-search-appointments").value.toLowerCase();
    const docAptTbody = document.getElementById("doctor-appointments-table-body");
    docAptTbody.innerHTML = "";

    const docApts = appointments.filter(a => a.doctorId === this.currentUser.id);
    
    // Filter
    const filtered = docApts.filter(a => {
      return a.patientName.toLowerCase().includes(doctorSearchQuery) || 
             a.reason.toLowerCase().includes(doctorSearchQuery) || 
             a.status.toLowerCase().includes(doctorSearchQuery);
    });

    if (filtered.length === 0) {
      docAptTbody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: var(--text-muted); padding:20px;">No scheduled appointments found.</td></tr>`;
      return;
    }

    // Sort confirmed/rescheduled first, completed/canceled last
    filtered.sort((a, b) => {
      const activeStates = ["Confirmed", "Rescheduled"];
      const aIsActive = activeStates.includes(a.status);
      const bIsActive = activeStates.includes(b.status);
      if (aIsActive && !bIsActive) return -1;
      if (!aIsActive && bIsActive) return 1;
      return new Date(b.date) - new Date(a.date);
    });

    filtered.forEach(apt => {
      let statusClass = "status-confirmed";
      if (apt.status === "Completed") statusClass = "status-completed";
      else if (apt.status === "Canceled") statusClass = "status-overdue";
      else if (apt.status === "Rescheduled") statusClass = "status-unpaid";

      const isActive = apt.status === "Confirmed" || apt.status === "Rescheduled";

      docAptTbody.innerHTML += `
        <tr>
          <td>
            <div style="font-weight:600;">${apt.patientName}</div>
            <div style="font-size:0.75rem; color:var(--text-muted);">${apt.patientId}</div>
          </td>
          <td><strong>${apt.date}</strong></td>
          <td>${apt.time}</td>
          <td style="max-width:200px; text-overflow:ellipsis; overflow:hidden;">${apt.reason}</td>
          <td><span class="status-pill ${statusClass}">${apt.status}</span></td>
          <td>
            ${isActive ? `
              <div style="display:flex; gap:6px;">
                <button class="btn btn-primary" style="padding: 4px 8px; font-size:0.75rem;" onclick="app.startConsultation('${apt.id}', '${apt.patientId}', '${apt.patientName}', '${apt.reason.replace(/'/g, "\\'")}')">
                  <i data-lucide="stethoscope" style="width:12px; height:12px;"></i> Consult
                </button>
                <button class="btn btn-secondary" style="padding: 4px 8px; font-size:0.75rem;" onclick="app.openRescheduleModal('${apt.id}', '${apt.date}', '${apt.time}')">
                  Reschedule
                </button>
                <button class="btn btn-danger" style="padding: 4px 8px; font-size:0.75rem;" onclick="app.doctorCancelAppointment('${apt.id}')">
                  Cancel
                </button>
              </div>
            ` : `
              <span style="font-size:0.8rem; color:var(--text-muted);">-</span>
            `}
          </td>
        </tr>
      `;
    });
    lucide.createIcons();
  }

  // Doctor Queue call next patient
  handleCallNextQueuePatient() {
    const doctors = window.HMSStore.get("doctors");
    const doc = doctors.find(d => d.id === this.currentUser.id);

    if (!doc || doc.queue.length === 0) {
      this.showToast("No patients in queue", "warning");
      return;
    }

    const activePatientId = doc.queue[0];
    const patients = window.HMSStore.get("patients");
    const pat = patients.find(p => p.id === activePatientId);
    
    // Voice call simulation
    this.addNotification(`Calling Ticket Q-${activePatientId.substring(4,8)} (${pat ? pat.name : "Patient"}) to Consultation Cabin.`, "success");
    
    // Play audio beep
    try {
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(440, audioCtx.currentTime);
      gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
      osc.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      osc.start();
      setTimeout(() => osc.stop(), 200);
    } catch(e) {}
  }

  handleConcludeActiveConsultation() {
    const doctors = window.HMSStore.get("doctors");
    const doc = doctors.find(d => d.id === this.currentUser.id);

    if (!doc || doc.queue.length === 0) {
      this.showToast("No active patient in consultation room.", "warning");
      return;
    }

    const activePatientId = doc.queue[0];
    const patients = window.HMSStore.get("patients");
    const pat = patients.find(p => p.id === activePatientId);
    const appointments = window.HMSStore.get("appointments");
    
    // Find active appointment to pull details
    const activeApt = appointments.find(a => a.patientId === activePatientId && a.doctorId === this.currentUser.id && a.status === "Confirmed");
    
    if (activeApt) {
      this.startConsultation(activeApt.id, activePatientId, pat.name, activeApt.reason);
    } else {
      this.startConsultation("", activePatientId, pat ? pat.name : "Walk-in Patient", "General Checkup consultation");
    }
  }

  startConsultation(aptId, patId, patName, reason) {
    this.switchView("doctor-consultation");
    
    document.getElementById("consult-patient-id").value = patId;
    document.getElementById("consult-appointment-id").value = aptId;
    document.getElementById("consult-patient-name").value = patName;
    document.getElementById("consult-patient-reason").value = reason;
    document.getElementById("consult-editor-title").textContent = `Consultation File: ${patName} (${patId})`;

    // Reset fields
    document.getElementById("consult-diagnosis").value = "";
    document.getElementById("consult-treatment").value = "";
    document.getElementById("consult-summary").value = "";

    // Clear recommendations preview
    document.getElementById("ai-rec-symptom-input").value = reason;
    document.getElementById("ai-drug-rec-results").style.display = "none";
    document.getElementById("ai-drug-rec-placeholder").style.display = "flex";
  }

  openRescheduleModal(aptId, date, time) {
    document.getElementById("resched-apt-id").value = aptId;
    document.getElementById("resched-date").value = date;
    document.getElementById("resched-time").value = time;
    document.getElementById("modal-reschedule-appointment").style.display = "flex";
  }

  handleAppointmentRescheduleSubmit() {
    const aptId = document.getElementById("resched-apt-id").value;
    const date = document.getElementById("resched-date").value;
    const time = document.getElementById("resched-time").value;

    if (!date || !time) {
      this.showToast("Please select schedule date and slot", "warning");
      return;
    }

    const appointments = window.HMSStore.get("appointments");
    const apt = appointments.find(a => a.id === aptId);

    if (apt) {
      const oldDate = apt.date;
      const oldTime = apt.time;
      apt.date = date;
      apt.time = time;
      apt.status = "Rescheduled";

      window.HMSStore.set("appointments", appointments);
      document.getElementById("modal-reschedule-appointment").style.display = "none";
      
      this.addNotification(`Rescheduled appointment for ${apt.patientName} to ${date} at ${time}.`, "success");
      window.HMSStore.addLog(`Rescheduled appointment ${aptId}`, this.currentUser.name, "info");

      // Send Mock email notification
      const patients = window.HMSStore.get("patients");
      const pat = patients.find(p => p.id === apt.patientId);
      if (pat) {
        this.addNotification(`[Mock Email Sent] Rescheduling notice sent to ${pat.email}.`, "info");
      }

      this.renderDoctorDashboard();
    }
  }

  doctorCancelAppointment(aptId) {
    const appointments = window.HMSStore.get("appointments");
    const apt = appointments.find(a => a.id === aptId);
    
    if (apt) {
      apt.status = "Canceled";
      
      // Update queue
      const doctors = window.HMSStore.get("doctors");
      const doc = doctors.find(d => d.id === this.currentUser.id);
      if (doc && doc.queue) {
        doc.queue = doc.queue.filter(pid => pid !== apt.patientId);
        window.HMSStore.set("doctors", doctors);
      }

      window.HMSStore.set("appointments", appointments);
      this.addNotification(`Appointment for ${apt.patientName} canceled.`, "warning");
      window.HMSStore.addLog(`Doctor canceled appointment ${aptId}`, this.currentUser.name, "warning");

      // Send Mock email
      const patients = window.HMSStore.get("patients");
      const pat = patients.find(p => p.id === apt.patientId);
      if (pat) {
        this.addNotification(`[Mock Email Sent] Cancellation alert sent to ${pat.email}.`, "info");
      }

      this.renderDoctorDashboard();
    }
  }

  // AI Drug Suggestion trigger in consultation form
  handleAIDrugRecSubmit() {
    const query = document.getElementById("ai-rec-symptom-input").value.trim();
    if (!query) {
      this.showToast("Please input a clinical complaint or symptom keyword.", "warning");
      return;
    }

    const results = window.AIService.checkSymptoms(query);

    document.getElementById("ai-drug-rec-placeholder").style.display = "none";
    document.getElementById("ai-drug-rec-results").style.display = "block";
    
    const conditionTitle = document.getElementById("ai-drug-rec-condition");
    const recList = document.getElementById("ai-drug-rec-list");
    const adviceDiv = document.getElementById("ai-drug-rec-advice");

    conditionTitle.textContent = `Condition Match: ${results.predictions[0].disease} (Confidence: ${results.predictions[0].probability})`;
    
    recList.innerHTML = "";
    results.medicines.forEach(med => {
      recList.innerHTML += `
        <div style="background:rgba(148,163,184,0.06); padding:10px; border-radius:8px; border-left:3px solid var(--color-brand);">
          <strong style="display:block; font-size:0.85rem; color:var(--text-primary);">${med.name}</strong>
          <span style="display:block; font-size:0.75rem; color:var(--text-secondary);">Dosage: ${med.dose}</span>
          <span style="display:block; font-size:0.75rem; color:var(--text-muted);">Purpose: ${med.purpose}</span>
          <button class="btn btn-primary" style="padding: 2px 6px; font-size: 0.7rem; margin-top: 5px;" onclick="app.insertDrugIntoPrescription('${med.name} - ${med.dose} (${med.purpose})')">Add to prescription</button>
        </div>
      `;
    });

    adviceDiv.textContent = `Clinical Guidance: ${results.advice}`;
  }

  insertDrugIntoPrescription(text) {
    const textarea = document.getElementById("consult-treatment");
    const currentVal = textarea.value;
    textarea.value = currentVal ? `${currentVal}\n• ${text}` : `• ${text}`;
    this.showToast("Drug added to prescription text box", "success");
  }

  // Consultation Submission
  handleConsultationFormSubmit() {
    const patId = document.getElementById("consult-patient-id").value;
    const aptId = document.getElementById("consult-appointment-id").value;
    const diagnosis = document.getElementById("consult-diagnosis").value.trim();
    const treatment = document.getElementById("consult-treatment").value.trim();
    const summary = document.getElementById("consult-summary").value.trim();

    if (!diagnosis || !treatment || !summary) {
      this.showToast("Please fill in all clinical evaluation boxes.", "warning");
      return;
    }

    const patients = window.HMSStore.get("patients");
    const pat = patients.find(p => p.id === patId);

    if (pat) {
      // Save case file record to history
      const record = {
        id: `rec-${Date.now()}`,
        date: new Date().toLocaleDateString(),
        type: "Checkup",
        doctor: this.currentUser.name,
        diagnosis: diagnosis,
        treatment: treatment,
        fileUrl: null,
        fileName: null,
        summary: summary
      };

      pat.medicalHistory.push(record);
      window.HMSStore.set("patients", patients);

      // Mark appointment as Completed
      if (aptId) {
        const appointments = window.HMSStore.get("appointments");
        const apt = appointments.find(a => a.id === aptId);
        if (apt) {
          apt.status = "Completed";
          window.HMSStore.set("appointments", appointments);
        }
      }

      // Generate invoice bill for this consultation (₹1000.00 standard consultation fee)
      const invoices = window.HMSStore.get("invoices");
      const newInv = {
        id: `inv-${Date.now().toString().substring(5, 12)}`,
        patientId: patId,
        patientName: pat.name,
        date: new Date().toLocaleDateString(),
        amount: 1000.00,
        services: [
          { name: `Outpatient Consultation - ${this.currentUser.name}`, cost: 1000.00 }
        ],
        status: "Unpaid",
        paymentMethod: "-"
      };
      invoices.push(newInv);
      window.HMSStore.set("invoices", invoices);

      // Remove from queue
      const doctors = window.HMSStore.get("doctors");
      const doc = doctors.find(d => d.id === this.currentUser.id);
      if (doc) {
        doc.queue = doc.queue.filter(pid => pid !== patId);
        doc.completedCount += 1;
        doc.revenue += 1000.00; // Share consultation billing
        window.HMSStore.set("doctors", doctors);
      }

      this.addNotification(`Consultation for ${pat.name} concluded. Case file written.`, "success");
      window.HMSStore.addLog(`Concluded consultation for ${pat.name}`, this.currentUser.name, "success");

      // Send Mock invoice alert email
      this.addNotification(`[Mock Email Sent] Invoice ${newInv.id} (₹1000.00) issued to ${pat.email}.`, "info");

      // Go back to doctor dashboard
      this.switchView("doctor-dashboard");
    }
  }

  // ----------------------------------------------------
  // ADMIN PORTAL LOGIC
  // ----------------------------------------------------
  renderAdminDashboard() {
    const patients = window.HMSStore.get("patients");
    const doctors = window.HMSStore.get("doctors");
    const invoices = window.HMSStore.get("invoices");

    document.getElementById("adm-kpi-patients").textContent = patients.length;
    document.getElementById("adm-kpi-doctors").textContent = doctors.length;
    
    const totalRev = invoices.filter(i => i.status === "Paid").reduce((acc, current) => acc + current.amount, 0);
    document.getElementById("adm-kpi-revenue").textContent = `₹${totalRev.toFixed(2)}`;

    // Render Admin Doctors Staff list
    const docTbody = document.getElementById("admin-doctors-table-body");
    docTbody.innerHTML = "";

    doctors.forEach(doc => {
      const scheduleText = doc.schedule.join(", ");
      const slotsText = doc.slots.slice(0, 3).join(", ") + (doc.slots.length > 3 ? "..." : "");
      
      docTbody.innerHTML += `
        <tr>
          <td>
            <div style="display:flex; align-items:center; gap:10px;">
              <img src="${doc.image}" class="user-avatar" style="width:32px; height:32px;">
              <div>
                <strong style="display:block;">${doc.name}</strong>
                <span style="font-size:0.75rem; color:var(--text-muted);">${doc.email}</span>
              </div>
            </div>
          </td>
          <td><span class="status-pill status-confirmed">${doc.specialty}</span></td>
          <td style="font-size:0.8rem; max-width:180px; text-overflow:ellipsis; overflow:hidden;">${scheduleText}</td>
          <td style="font-size:0.8rem;">${slotsText}</td>
          <td><strong>${doc.completedCount}</strong> sessions</td>
          <td><strong>₹${doc.revenue.toFixed(2)}</strong></td>
          <td>
            <button class="btn btn-danger" style="padding: 4px 8px; font-size: 0.75rem;" onclick="app.deregisterDoctor('${doc.id}')">
              Deregister
            </button>
          </td>
        </tr>
      `;
    });

    this.renderAdminCharts(doctors, invoices);
  }

  deregisterDoctor(docId) {
    if (confirm("Are you sure you want to deregister this doctor?")) {
      let doctors = window.HMSStore.get("doctors");
      const doc = doctors.find(d => d.id === docId);
      doctors = doctors.filter(d => d.id !== docId);
      window.HMSStore.set("doctors", doctors);
      
      this.addNotification(`Staff member ${doc ? doc.name : docId} deregistered.`, "warning");
      window.HMSStore.addLog(`Deregistered doctor ${docId}`, this.currentUser.name, "warning");
      this.renderAdminDashboard();
    }
  }

  handleRegisterDoctorSubmit() {
    const name = document.getElementById("add-doc-name").value.trim();
    const email = document.getElementById("add-doc-email").value.trim();
    const specialty = document.getElementById("add-doc-specialty").value;

    const days = [];
    document.querySelectorAll("input[name='doc-schedule-day']:checked").forEach(cb => days.push(cb.value));
    
    const slots = [];
    document.querySelectorAll("input[name='doc-hours-slot']:checked").forEach(cb => slots.push(cb.value));

    if (!name || !email || days.length === 0 || slots.length === 0) {
      this.showToast("All fields, scheduling days, and timeslots are required.", "warning");
      return;
    }

    const doctors = window.HMSStore.get("doctors");
    if (doctors.some(d => d.email.toLowerCase() === email.toLowerCase())) {
      this.showToast("Doctor with this email already exists.", "danger");
      return;
    }

    const newDoc = {
      id: `doc-${Date.now()}`,
      name: name,
      specialty: specialty,
      rating: 5.0,
      email: email,
      password: "password123",
      image: "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=150&h=150&fit=crop&crop=face",
      schedule: days,
      slots: slots,
      queue: [],
      completedCount: 0,
      revenue: 0.0
    };

    doctors.push(newDoc);
    window.HMSStore.set("doctors", doctors);
    
    document.getElementById("modal-add-doctor").style.display = "none";
    this.addNotification(`Registered staff practitioner: ${name}`, "success");
    window.HMSStore.addLog(`Registered doctor ${newDoc.id} (${name})`, this.currentUser.name, "success");

    this.renderAdminDashboard();
  }

  // Admin Charts Rendering (Chart.js integration)
  renderAdminCharts(doctors, invoices) {
    const isDark = document.documentElement.getAttribute("data-theme") === "dark";
    const gridColor = isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)";
    const textColor = isDark ? "#94a3b8" : "#475569";

    // 1. Department Doughnut Chart
    const deptCtx = document.getElementById("admin-dept-chart").getContext("2d");
    
    // Count doctors by department
    const specialties = ["General Medicine", "Cardiology", "Pediatrics", "Neurology", "Orthopedics"];
    const counts = specialties.map(spec => doctors.filter(d => d.specialty === spec).length);

    if (this.charts.dept) {
      this.charts.dept.destroy();
    }

    this.charts.dept = new Chart(deptCtx, {
      type: "doughnut",
      data: {
        labels: specialties,
        datasets: [{
          data: counts,
          backgroundColor: ["#0284c7", "#3b82f6", "#10b981", "#fbbf24", "#f87171"],
          borderWidth: isDark ? 2 : 1,
          borderColor: isDark ? "#111827" : "#ffffff"
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: "right",
            labels: { color: textColor, font: { family: "Outfit" } }
          }
        }
      }
    });

    // 2. Billing Revenue Stacked Bar
    const revCtx = document.getElementById("admin-revenue-chart").getContext("2d");
    
    // Get paid vs unpaid amounts
    const paidSum = invoices.filter(i => i.status === "Paid").reduce((acc, curr) => acc + curr.amount, 0);
    const unpaidSum = invoices.filter(i => i.status !== "Paid").reduce((acc, curr) => acc + curr.amount, 0);

    if (this.charts.revenue) {
      this.charts.revenue.destroy();
    }

    this.charts.revenue = new Chart(revCtx, {
      type: "bar",
      data: {
        labels: ["Ledger Receivables (INR)"],
        datasets: [
          {
            label: "Processed Payments",
            data: [paidSum],
            backgroundColor: "#10b981",
            borderRadius: 8
          },
          {
            label: "Pending Balances",
            data: [unpaidSum],
            backgroundColor: "#f59e0b",
            borderRadius: 8
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          x: {
            stacked: true,
            grid: { display: false },
            ticks: { color: textColor }
          },
          y: {
            stacked: true,
            grid: { color: gridColor },
            ticks: { color: textColor }
          }
        },
        plugins: {
          legend: {
            position: "bottom",
            labels: { color: textColor, font: { family: "Outfit" } }
          }
        }
      }
    });
  }

  // Admin Logs Filtering & Pagination
  renderAdminAuditLogs() {
    const searchFilter = document.getElementById("logs-filter-search").value.toLowerCase();
    const tbody = document.getElementById("admin-logs-table-body");
    tbody.innerHTML = "";

    const logs = window.HMSStore.get("audit_logs") || [];

    if (logs.length === 0) {
      tbody.innerHTML = `<tr><td colspan="4" style="text-align: center; color: var(--text-muted);">No log records saved.</td></tr>`;
      document.getElementById("logs-pagination-info").textContent = "Showing 0 entries";
      return;
    }

    // Filter
    const filtered = logs.filter(log => {
      return log.event.toLowerCase().includes(searchFilter) ||
             log.user.toLowerCase().includes(searchFilter) ||
             log.type.toLowerCase().includes(searchFilter);
    });

    if (filtered.length === 0) {
      tbody.innerHTML = `<tr><td colspan="4" style="text-align: center; color: var(--text-muted);">No matching log entries found.</td></tr>`;
      document.getElementById("logs-pagination-info").textContent = "Showing 0 entries";
      return;
    }

    // Paginate
    const totalEntries = filtered.length;
    const totalPages = Math.ceil(totalEntries / this.logsPageSize);
    
    if (this.logsCurrentPage > totalPages) {
      this.logsCurrentPage = totalPages;
    }
    
    const startIndex = (this.logsCurrentPage - 1) * this.logsPageSize;
    const endIndex = Math.min(startIndex + this.logsPageSize, totalEntries);
    const paginatedItems = filtered.slice(startIndex, endIndex);

    paginatedItems.forEach(log => {
      let catClass = "status-confirmed";
      if (log.type === "system") catClass = "status-unpaid";
      else if (log.type === "success") catClass = "status-paid";
      else if (log.type === "warning") catClass = "status-overdue";

      tbody.innerHTML += `
        <tr>
          <td><span style="font-family:var(--font-title); font-size:0.8rem; color:var(--text-muted);">${log.timestamp}</span></td>
          <td><strong>${log.user}</strong></td>
          <td style="font-size:0.88rem;">${log.event}</td>
          <td><span class="status-pill ${catClass}">${log.type}</span></td>
        </tr>
      `;
    });

    document.getElementById("logs-pagination-info").textContent = `Showing ${startIndex + 1}-${endIndex} of ${totalEntries} entries`;

    // Render pagination buttons
    const wrapper = document.querySelector("#admin-logs-container .pagination-buttons");
    wrapper.innerHTML = `
      <button class="btn btn-secondary" style="padding: 6px 12px;" ${this.logsCurrentPage === 1 ? "disabled" : ""} onclick="app.setLogsPage(${this.logsCurrentPage - 1})"><i data-lucide="chevron-left"></i></button>
      <button class="btn btn-secondary" style="padding: 6px 12px;" ${this.logsCurrentPage === totalPages ? "disabled" : ""} onclick="app.setLogsPage(${this.logsCurrentPage + 1})"><i data-lucide="chevron-right"></i></button>
    `;
    lucide.createIcons();
  }

  setLogsPage(page) {
    this.logsCurrentPage = page;
    this.renderAdminAuditLogs();
  }

  exportAuditLogsToCSV() {
    const logs = window.HMSStore.get("audit_logs") || [];
    if (logs.length === 0) {
      this.showToast("No log records to export", "warning");
      return;
    }

    let csv = "Timestamp,Actor,Event,Category\n";
    logs.forEach(log => {
      const cleanEvent = log.event.replace(/"/g, '""');
      csv += `"${log.timestamp}","${log.user}","${cleanEvent}","${log.type}"\n`;
    });

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `CareFlow_System_AuditTrail_${Date.now()}.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    this.showToast("CSV Audit file downloaded successfully", "success");
    window.HMSStore.addLog("Exported audit trail to CSV", this.currentUser.name, "info");
  }

  // Global Search Box Handler
  handleGlobalSearchFilter(query) {
    const q = query.toLowerCase();
    
    if (this.activeView === "patient-history") {
      document.getElementById("history-filter-search").value = query;
      this.historyCurrentPage = 1;
      this.renderPatientHistory();
    } else if (this.activeView === "doctor-dashboard") {
      document.getElementById("doctor-search-appointments").value = query;
      this.renderDoctorDashboard();
    } else if (this.activeView === "admin-dashboard" && document.getElementById("admin-logs-container").style.display === "block") {
      document.getElementById("logs-filter-search").value = query;
      this.logsCurrentPage = 1;
      this.renderAdminAuditLogs();
    }
  }

  // ----------------------------------------------------
  // AI SCREENER & WIDGET LOGIC
  // ----------------------------------------------------
  handleAISymptomCheckSubmit() {
    const text = document.getElementById("ai-symptom-input-textarea").value.trim();
    if (!text) {
      this.showToast("Please describe what you are feeling first.", "warning");
      return;
    }

    const loader = document.getElementById("btn-trigger-symptom-check");
    loader.disabled = true;
    loader.innerHTML = `<span style="border: 2px solid #fff; border-top: 2px solid transparent; border-radius: 50%; width: 14px; height: 14px; animation: pulse-border 1s linear infinite; display: inline-block; margin-right: 8px;"></span> Evaluating symptoms...`;

    setTimeout(() => {
      const results = window.AIService.checkSymptoms(text);

      loader.disabled = false;
      loader.innerHTML = `<i data-lucide="sparkles"></i> <span>Execute AI Screening Diagnostics</span>`;
      lucide.createIcons();

      document.getElementById("symptom-results-container").style.display = "block";

      // Render diseases
      const list = document.getElementById("symptom-results-list");
      list.innerHTML = "";
      results.predictions.forEach(p => {
        let sevClass = "status-confirmed";
        if (p.severity === "High") sevClass = "status-unpaid";
        else if (p.severity === "Critical") sevClass = "status-overdue";
        else if (p.severity === "Low") sevClass = "status-completed";

        list.innerHTML += `
          <div style="background:rgba(148,163,184,0.06); padding:10px; border-radius:8px; display:flex; justify-content:space-between; align-items:center;">
            <div>
              <strong style="display:block; font-size:0.88rem;">${p.disease}</strong>
              <span style="font-size:0.75rem; color:var(--text-secondary);">Match Confidence</span>
            </div>
            <div style="text-align:right;">
              <span class="status-pill ${sevClass}" style="margin-bottom:4px; font-size:0.7rem;">${p.severity} Severity</span>
              <strong style="display:block; color:var(--color-brand);">${p.probability}</strong>
            </div>
          </div>
        `;
      });

      // Render advice & meds
      document.getElementById("symptom-results-specialty").textContent = results.specialty;
      document.getElementById("symptom-results-advice").textContent = results.advice;

      const medsList = document.getElementById("symptom-results-meds");
      medsList.innerHTML = "";
      results.medicines.forEach(m => {
        medsList.innerHTML += `<li>*${m.name}* (${m.dose}) - ${m.purpose}</li>`;
      });

      window.HMSStore.addLog(`AI Diagnostic symptom check executed`, this.currentUser.name, "info");
    }, 1200);
  }

  // Floating chatbot drawer submit logic
  handleChatbotMessageSubmit() {
    const input = document.getElementById("chatbot-user-input");
    const text = input.value.trim();
    if (!text) return;

    const container = document.getElementById("chatbot-messages-container");
    
    // Append User Bubble
    const userBubble = document.createElement("div");
    userBubble.className = "chat-bubble user";
    userBubble.textContent = text;
    container.appendChild(userBubble);
    
    input.value = "";
    container.scrollTop = container.scrollHeight;

    // Typing simulated indicator
    const typingBubble = document.createElement("div");
    typingBubble.className = "chat-bubble bot";
    typingBubble.innerHTML = `<span style="display:inline-flex; gap:3px;"><span style="width:5px; height:5px; background:var(--text-muted); border-radius:50%; animation: pulse-border 1s infinite;"></span><span style="width:5px; height:5px; background:var(--text-muted); border-radius:50%; animation: pulse-border 1s infinite 0.2s;"></span><span style="width:5px; height:5px; background:var(--text-muted); border-radius:50%; animation: pulse-border 1s infinite 0.4s;"></span></span>`;
    container.appendChild(typingBubble);
    container.scrollTop = container.scrollHeight;

    setTimeout(() => {
      typingBubble.remove();
      
      const botResponse = window.AIService.getResponse(text);
      const botBubble = document.createElement("div");
      botBubble.className = "chat-bubble bot";
      botBubble.innerHTML = botResponse;
      
      container.appendChild(botBubble);
      container.scrollTop = container.scrollHeight;
    }, 800);
  }

  // Simulated OCR scan click
  triggerPrescriptionOCR() {
    const dropdown = document.getElementById("mock-ocr-dropdown");
    const templateKey = dropdown.value;
    
    const overlay = document.getElementById("ocr-scan-overlay");
    const outputCard = document.getElementById("ocr-output-card");
    
    overlay.style.display = "flex";
    outputCard.style.display = "none";

    setTimeout(() => {
      overlay.style.display = "none";
      outputCard.style.display = "block";

      const details = window.AIService.parsePrescriptionOCR(templateKey);

      document.getElementById("ocr-confidence-badge").textContent = `${details.confidence} accuracy`;
      document.getElementById("ocr-res-doctor").textContent = details.doctorName;
      document.getElementById("ocr-res-clinic").textContent = details.clinicName;
      document.getElementById("ocr-res-date").textContent = details.date;
      document.getElementById("ocr-res-instructions").textContent = details.instructions;

      const drugsList = document.getElementById("ocr-res-drugs");
      drugsList.innerHTML = "";
      details.drugs.forEach(d => {
        drugsList.innerHTML += `
          <li>
            <strong>${d.name}</strong> - ${d.dose} (Dosage schedule: ${d.frequency} for ${d.duration})
          </li>
        `;
      });

      this.addNotification(`OCR Scan Complete: Parsed prescription from ${details.doctorName}`, "success");
      window.HMSStore.addLog(`Executed OCR scan check on prescription`, this.currentUser.name, "success");
    }, 1500);
  }

  // Simulated report summary click
  triggerReportSummarization() {
    const dropdown = document.getElementById("mock-summary-dropdown");
    const templateKey = dropdown.value;

    const overlay = document.getElementById("summary-scan-overlay");
    const outputCard = document.getElementById("summary-output-card");

    overlay.style.display = "flex";
    outputCard.style.display = "none";

    setTimeout(() => {
      overlay.style.display = "none";
      outputCard.style.display = "block";

      const details = window.AIService.summarizeReport(templateKey);

      document.getElementById("sum-res-type").textContent = details.reportType;
      
      const vitalsText = `Blood Pressure: ${details.vitals.BP} | Heart Rate: ${details.vitals.Pulse} | Body Temp: ${details.vitals.Temp}`;
      document.getElementById("sum-res-vitals").textContent = vitalsText;

      const abList = document.getElementById("sum-res-abnormalities");
      abList.innerHTML = "";
      details.abnormalities.forEach(ab => {
        abList.innerHTML += `
          <div style="font-size:0.8rem; margin-bottom:4px; display:flex; justify-content:space-between; width:100%; max-width:400px;">
            <span>• test: <strong>${ab.test}</strong>: <span class="abnormal-indicator">${ab.value}</span> (healthy reference: ${ab.range})</span>
            <span class="status-pill status-overdue" style="font-size:0.65rem; padding: 2px 6px;">${ab.status}</span>
          </div>
        `;
      });

      document.getElementById("sum-res-executive").textContent = details.clinicalSummary;

      const recsList = document.getElementById("sum-res-recs");
      recsList.innerHTML = "";
      details.recommendations.forEach(rec => {
        recsList.innerHTML += `<li>${rec}</li>`;
      });

      this.addNotification(`AI report summary ready for ${details.reportType}`, "success");
      window.HMSStore.addLog(`AI Report Summarization executed on lab report`, this.currentUser.name, "success");
      
      // Save summary to medical history
      const patients = window.HMSStore.get("patients");
      const pat = patients.find(p => p.id === this.currentUser.id);
      
      if (pat) {
        const hasDuplicate = pat.medicalHistory.some(m => m.diagnosis === details.reportType && m.date === details.date);
        if (!hasDuplicate) {
          pat.medicalHistory.push({
            id: `rec-ai-${Date.now()}`,
            date: details.date,
            type: "Lab Report Summary",
            doctor: "CareFlow AI Diagnostician",
            diagnosis: details.reportType,
            treatment: details.recommendations.join(". "),
            fileUrl: `${templateKey}_report.pdf`,
            fileName: `${templateKey.toUpperCase()}_Report.pdf`,
            summary: details.clinicalSummary
          });
          window.HMSStore.set("patients", patients);
        }
      }

    }, 1500);
  }
}

// Instantiate the application in window scope
window.addEventListener("DOMContentLoaded", () => {
  window.app = new CareFlowApp();
});
