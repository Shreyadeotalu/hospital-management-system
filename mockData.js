// CareFlow - Mock Database & AI Dictionary
// This file initializes and exports initial data, maintaining state in localStorage with Indian Rupee (₹) values.

const DEFAULT_DOCTORS = [
  {
    id: "doc-1",
    name: "Dr. Alexander Carter",
    specialty: "Cardiology",
    rating: 4.9,
    email: "carter@hospital.com",
    password: "password123",
    image: "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=150&h=150&fit=crop&crop=face",
    schedule: ["Monday", "Wednesday", "Friday"],
    slots: ["09:00 AM", "10:30 AM", "01:00 PM", "03:30 PM"],
    queue: ["pat-2"],
    completedCount: 24,
    revenue: 48000
  },
  {
    id: "doc-2",
    name: "Dr. Sarah Jenkins",
    specialty: "Pediatrics",
    rating: 4.8,
    email: "jenkins@hospital.com",
    password: "password123",
    image: "https://images.unsplash.com/photo-1594824813573-246434de83fb?w=150&h=150&fit=crop&crop=face",
    schedule: ["Monday", "Tuesday", "Thursday"],
    slots: ["09:30 AM", "11:00 AM", "02:00 PM", "04:30 PM"],
    queue: [],
    completedCount: 38,
    revenue: 38000
  },
  {
    id: "doc-3",
    name: "Dr. Marcus Vance",
    specialty: "Neurology",
    rating: 4.7,
    email: "vance@hospital.com",
    password: "password123",
    image: "https://images.unsplash.com/photo-1537368910025-700350fe46c7?w=150&h=150&fit=crop&crop=face",
    schedule: ["Tuesday", "Wednesday", "Thursday"],
    slots: ["10:00 AM", "11:30 AM", "01:30 PM", "03:00 PM"],
    queue: [],
    completedCount: 15,
    revenue: 37500
  },
  {
    id: "doc-4",
    name: "Dr. Elena Rostova",
    specialty: "General Medicine",
    rating: 4.9,
    email: "rostova@hospital.com",
    password: "password123",
    image: "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=150&h=150&fit=crop&crop=face",
    schedule: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
    slots: ["08:30 AM", "09:45 AM", "11:00 AM", "02:00 PM", "03:15 PM", "04:30 PM"],
    queue: ["pat-1"],
    completedCount: 52,
    revenue: 26000
  },
  {
    id: "doc-5",
    name: "Dr. Kenji Takahashi",
    specialty: "Orthopedics",
    rating: 4.6,
    email: "takahashi@hospital.com",
    password: "password123",
    image: "https://images.unsplash.com/photo-1622253692010-333f2da6031d?w=150&h=150&fit=crop&crop=face",
    schedule: ["Wednesday", "Thursday", "Friday"],
    slots: ["09:00 AM", "10:00 AM", "11:00 AM", "02:00 PM", "03:00 PM"],
    queue: [],
    completedCount: 18,
    revenue: 27000
  }
];

const DEFAULT_PATIENTS = [
  {
    id: "pat-1",
    name: "John Doe",
    email: "john@example.com",
    password: "password123",
    age: 34,
    gender: "Male",
    phone: "+1 (555) 234-5678",
    bloodGroup: "O+",
    allergies: "Penicillin",
    medicalHistory: [
      {
        id: "rec-101",
        date: "2026-05-12",
        type: "Checkup",
        doctor: "Dr. Elena Rostova",
        diagnosis: "Seasonal Allergies",
        treatment: "Claritin 10mg daily. Rest.",
        fileUrl: null,
        fileName: null,
        summary: "Patient presented with sneezing and nasal congestion. Diagnosed with seasonal allergic rhinitis. Prescribed antihistamines."
      },
      {
        id: "rec-102",
        date: "2026-06-20",
        type: "Lab Report",
        doctor: "Dr. Alexander Carter",
        diagnosis: "Mild Hypertension",
        treatment: "Monitor sodium intake, recheck blood pressure in 1 month.",
        fileUrl: "mock_ecg_report.pdf",
        fileName: "ECG_Report_June.pdf",
        summary: "Cardiology screening. Vitals normal. BP slightly elevated at 135/85 mmHg. Mild sinus bradycardia observed, no immediate risk."
      }
    ]
  },
  {
    id: "pat-2",
    name: "Jane Smith",
    email: "jane@example.com",
    password: "password123",
    age: 28,
    gender: "Female",
    phone: "+1 (555) 876-5432",
    bloodGroup: "A-",
    allergies: "Nuts, Sulfa drugs",
    medicalHistory: [
      {
        id: "rec-103",
        date: "2026-04-05",
        type: "Prescription",
        doctor: "Dr. Sarah Jenkins",
        diagnosis: "Acute Bronchitis",
        treatment: "Amoxicillin 500mg, Albuterol inhaler.",
        fileUrl: null,
        fileName: null,
        summary: "Presented with persistent productive cough. Clear chest X-ray. Prescribed course of antibiotics and bronchodilator."
      }
    ]
  }
];

const DEFAULT_APPOINTMENTS = [
  {
    id: "apt-101",
    patientId: "pat-1",
    patientName: "John Doe",
    doctorId: "doc-4",
    doctorName: "Dr. Elena Rostova",
    specialty: "General Medicine",
    date: "2026-07-06",
    time: "09:45 AM",
    reason: "Follow-up checkup on allergy treatment and blood pressure.",
    status: "Confirmed", // Confirmed, Rescheduled, Canceled, Completed
    queueNo: 1
  },
  {
    id: "apt-102",
    patientId: "pat-2",
    patientName: "Jane Smith",
    doctorId: "doc-1",
    doctorName: "Dr. Alexander Carter",
    specialty: "Cardiology",
    date: "2026-07-06",
    time: "10:30 AM",
    reason: "Occasional chest discomfort during high-intensity exercise.",
    status: "Confirmed",
    queueNo: 1
  },
  {
    id: "apt-103",
    patientId: "pat-1",
    patientName: "John Doe",
    doctorId: "doc-2",
    doctorName: "Dr. Sarah Jenkins",
    specialty: "Pediatrics",
    date: "2026-06-15",
    time: "02:00 PM",
    reason: "Child checkup for nephew.",
    status: "Completed",
    queueNo: null
  }
];

const DEFAULT_INVOICES = [
  {
    id: "inv-201",
    patientId: "pat-1",
    patientName: "John Doe",
    date: "2026-06-20",
    amount: 1500.00,
    services: [
      { name: "Cardiology Consultation", cost: 1000.00 },
      { name: "Electrocardiogram (ECG)", cost: 500.00 }
    ],
    status: "Paid", // Paid, Unpaid, Overdue
    paymentMethod: "Credit Card"
  },
  {
    id: "inv-202",
    patientId: "pat-2",
    patientName: "Jane Smith",
    date: "2026-07-05",
    amount: 2500.00,
    services: [
      { name: "Initial Cardiology Consultation", cost: 1500.00 },
      { name: "Echocardiogram Diagnostic", cost: 1000.00 }
    ],
    status: "Unpaid",
    paymentMethod: "-"
  },
  {
    id: "inv-203",
    patientId: "pat-1",
    patientName: "John Doe",
    date: "2026-05-12",
    amount: 750.00,
    services: [
      { name: "General Checkup consultation", cost: 750.00 }
    ],
    status: "Paid",
    paymentMethod: "Insurance Claim"
  }
];

// AI Symptom database mapping key symptoms to potential diagnoses and recommendation models
const AI_SYMPTOM_DB = {
  cardiovascular: {
    keywords: ["chest pain", "shortness of breath", "sweating", "left arm pain", "heart racing", "palpitations"],
    predictions: [
      { disease: "Angina Pectoris", probability: "75%", severity: "High" },
      { disease: "Myocardial Infarction (Heart Attack)", probability: "35%", severity: "Critical" },
      { disease: "Panic Attack / Anxiety", probability: "20%", severity: "Moderate" }
    ],
    specialty: "Cardiology",
    medicines: [
      { name: "Aspirin 81mg", dose: "1 tablet daily", purpose: "Blood thinner (emergency precaution)" },
      { name: "Nitroglycerin 0.4mg", dose: "1 sublingual tablet under tongue", purpose: "Vasodilator (under prescription only)" }
    ],
    advice: "CRITICAL: If you are experiencing radiating pain down your left arm, heavy pressure on your chest, or crushing discomfort, please seek immediate emergency medical care."
  },
  respiratory: {
    keywords: ["cough", "fever", "sore throat", "wheezing", "chest congestion", "mucus"],
    predictions: [
      { disease: "Acute Bronchitis", probability: "80%", severity: "Moderate" },
      { disease: "Influenza (Flu)", probability: "65%", severity: "Moderate" },
      { disease: "Pneumonia", probability: "40%", severity: "High" }
    ],
    specialty: "General Medicine",
    medicines: [
      { name: "Dextromethorphan HBr", dose: "10ml every 6-8 hours", purpose: "Cough suppressant" },
      { name: "Acetaminophen 500mg", dose: "1-2 tablets every 6 hours", purpose: "Fever reducer and pain reliever" }
    ],
    advice: "Rest, drink plenty of warm fluids, and isolate if contagious. Monitor blood oxygen levels; if breathing becomes labored, visit an urgent care clinic."
  },
  neurological: {
    keywords: ["headache", "migraine", "dizziness", "visual aura", "nausea", "sensitivity to light", "sensitivity to sound"],
    predictions: [
      { disease: "Migraine with Aura", probability: "85%", severity: "Moderate" },
      { disease: "Tension Headache", probability: "60%", severity: "Low" },
      { disease: "Vestibular Neuritis", probability: "30%", severity: "Moderate" }
    ],
    specialty: "Neurology",
    medicines: [
      { name: "Ibuprofen 400mg", dose: "1 tablet every 6 hours with food", purpose: "Anti-inflammatory pain relief" },
      { name: "Sumatriptan 50mg", dose: "1 tablet at onset of migraine", purpose: "Triptan (migraine-specific medication)" }
    ],
    advice: "Rest in a quiet, dark room. Limit screen time, stay hydrated, and keep a food diary to track potential triggers."
  },
  endocrine: {
    keywords: ["frequent urination", "extreme thirst", "weight loss", "fatigue", "dry mouth", "blurred vision"],
    predictions: [
      { disease: "Diabetes Mellitus Type 2", probability: "70%", severity: "High" },
      { disease: "Diabetes Insipidus", probability: "25%", severity: "Moderate" },
      { disease: "Hyperthyroidism", probability: "20%", severity: "Moderate" }
    ],
    specialty: "General Medicine",
    medicines: [
      { name: "Metformin 500mg", dose: "1 tablet with dinner", purpose: "Improves insulin sensitivity" }
    ],
    advice: "Avoid sugary beverages and refined carbohydrates. Schedule a Fasting Blood Glucose test or HbA1c test with a clinician as soon as possible."
  },
  musculoskeletal: {
    keywords: ["joint pain", "stiffness", "swelling", "back ache", "knee pain", "muscle spasm"],
    predictions: [
      { disease: "Osteoarthritis", probability: "75%", severity: "Moderate" },
      { disease: "Rheumatoid Arthritis", probability: "45%", severity: "High" },
      { disease: "Lumbar Muscle Strain", probability: "35%", severity: "Low" }
    ],
    specialty: "Orthopedics",
    medicines: [
      { name: "Naproxen Sodium 220mg", dose: "1 tablet twice daily with water", purpose: "Long-lasting pain and swelling relief" },
      { name: "Glucosamine Chondroitin", dose: "1500mg daily", purpose: "Joint cartilage support" }
    ],
    advice: "Apply ice packs for acute swelling, or warm compresses for morning stiffness. Engage in low-impact exercises like walking to keep joints mobile."
  },
  digestive: {
    keywords: ["stomach pain", "heartburn", "acid reflux", "nausea", "bloating", "diarrhea", "vomiting"],
    predictions: [
      { disease: "Gastroesophageal Reflux Disease (GERD)", probability: "80%", severity: "Low" },
      { disease: "Gastritis", probability: "60%", severity: "Moderate" },
      { disease: "Gastroenteritis (Stomach Flu)", probability: "50%", severity: "Moderate" }
    ],
    specialty: "General Medicine",
    medicines: [
      { name: "Omeprazole 20mg", dose: "1 tablet in the morning 30 mins before breakfast", purpose: "Proton pump inhibitor (reduces acid)" },
      { name: "Bismuth Subsalicylate", dose: "30ml as needed", purpose: "Soothing relief for upset stomach" }
    ],
    advice: "Avoid spicy, greasy, acidic foods. Do not lie down within 3 hours of eating, and elevate the head of your bed slightly."
  }
};

// Initial setup of state in local storage (CareFlow namespaced)
function initializeLocalStorage() {
  if (!localStorage.getItem("careflow_doctors")) {
    localStorage.setItem("careflow_doctors", JSON.stringify(DEFAULT_DOCTORS));
  }
  if (!localStorage.getItem("careflow_patients")) {
    localStorage.setItem("careflow_patients", JSON.stringify(DEFAULT_PATIENTS));
  }
  if (!localStorage.getItem("careflow_appointments")) {
    localStorage.setItem("careflow_appointments", JSON.stringify(DEFAULT_APPOINTMENTS));
  }
  if (!localStorage.getItem("careflow_invoices")) {
    localStorage.setItem("careflow_invoices", JSON.stringify(DEFAULT_INVOICES));
  }
  if (!localStorage.getItem("careflow_audit_logs")) {
    const defaultLogs = [
      { timestamp: "2026-07-05 09:00:12", event: "CareFlow Core System Initialized", user: "System", type: "system" },
      { timestamp: "2026-07-05 10:15:33", event: "Patient Record 'pat-1' loaded successfully", user: "System", type: "info" },
      { timestamp: "2026-07-05 11:30:21", event: "Clinic revenue synchronised with ledger", user: "Admin", type: "success" }
    ];
    localStorage.setItem("careflow_audit_logs", JSON.stringify(defaultLogs));
  }
}

// Helper to access and save state
const HMSStore = {
  get(key) {
    return JSON.parse(localStorage.getItem(`careflow_${key}`));
  },
  set(key, data) {
    localStorage.setItem(`careflow_${key}`, JSON.stringify(data));
  },
  addLog(event, user = "System", type = "info") {
    const logs = this.get("audit_logs") || [];
    const now = new Date();
    const timestamp = now.getFullYear() + "-" + 
      String(now.getMonth() + 1).padStart(2, '0') + "-" + 
      String(now.getDate()).padStart(2, '0') + " " + 
      String(now.getHours()).padStart(2, '0') + ":" + 
      String(now.getMinutes()).padStart(2, '0') + ":" + 
      String(now.getSeconds()).padStart(2, '0');
    logs.unshift({ timestamp, event, user, type });
    this.set("audit_logs", logs);
  }
};

// Run initialization immediately on load
initializeLocalStorage();

// Exporting to global window scope so other files can access it in our browser SPA environment
window.HMSStore = HMSStore;
window.AI_SYMPTOM_DB = AI_SYMPTOM_DB;
