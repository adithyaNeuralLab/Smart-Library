import api from "./api";

export const platformService = {
    // AI Assistant & Document Intelligence
    chatAssistant: async (message) => (await api.post("/ai/chat", { message })).data,
    summarizeResource: async (resourceId) => (await api.get(`/ai/summarize/${resourceId}`)).data,
    summarizeText: async (title, content) => (await api.post("/ai/summarize-text", { title, content })).data,

    // Digital Library
    listDigital: async (params = {}) => (await api.get("/digital", { params })).data,
    uploadDigital: async (formData) =>
        (await api.post("/digital", formData, { headers: { "Content-Type": "multipart/form-data" } })).data,
    addBookmark: async (id, payload) => (await api.post(`/digital/${id}/bookmarks`, payload)).data,
    addAnnotation: async (id, payload) => (await api.post(`/digital/${id}/annotations`, payload)).data,
    updateProgress: async (id, payload) => (await api.put(`/digital/${id}/progress`, payload)).data,

    // Fines & Payments
    getMyFines: async () => (await api.get("/fines/my")).data,
    createFineOrder: async (borrowingId) => (await api.post(`/fines/create-order/${borrowingId}`)).data,
    verifyFinePayment: async (payload) => (await api.post("/fines/verify", payload)).data,
    getReceipt: async (receiptNumber) => (await api.get(`/fines/receipt/${receiptNumber}`)).data,

    // Gamification & Notifications
    getReadingAnalytics: async () => (await api.get("/gamification/analytics")).data,
    createChallenge: async (payload) => (await api.post("/gamification/challenges", payload)).data,
    joinChallenge: async (id) => (await api.post(`/gamification/challenges/${id}/join`)).data,
    getNotifications: async () => (await api.get("/gamification/notifications")).data,
    markNotificationsRead: async () => (await api.put("/gamification/notifications/read")).data,

    // Procurement & Vendors
    listVendors: async () => (await api.get("/procurement/vendors")).data,
    createVendor: async (payload) => (await api.post("/procurement/vendors", payload)).data,
    listProcurement: async () => (await api.get("/procurement/requests")).data,
    createProcurement: async (payload) => (await api.post("/procurement/requests", payload)).data,
    updateProcurement: async (id, payload) => (await api.put(`/procurement/requests/${id}`, payload)).data,

    // Inventory Audits & Scan
    listAudits: async () => (await api.get("/inventory/audits")).data,
    runAudit: async (payload) => (await api.post("/inventory/audit", payload)).data,
    updateCondition: async (bookId, payload) => (await api.put(`/inventory/condition/${bookId}`, payload)).data,
    scanIssueOrReturn: async (payload) => (await api.post("/borrowings/scan-action", payload)).data,
    getBookQr: async (bookId) => (await api.get(`/books/${bookId}/qr`)).data,
    parseOcrText: async (ocrText) => (await api.post("/books/ocr-parse", { ocrText })).data,
    autocompleteBooks: async (q) => (await api.get("/books/autocomplete", { params: { q } })).data,

    // Branches & Transfers
    listBranches: async () => (await api.get("/branches")).data,
    createBranch: async (payload) => (await api.post("/branches", payload)).data,
    listTransfers: async () => (await api.get("/branches/transfers")).data,
    createTransfer: async (payload) => (await api.post("/branches/transfers", payload)).data,
    updateTransfer: async (id, status) => (await api.put(`/branches/transfers/${id}`, { status })).data,

    // VTU Syllabus & Faculty Collections
    listVtuSyllabus: async (params = {}) => (await api.get("/syllabus/vtu", { params })).data,
    saveVtuSyllabus: async (payload) => (await api.post("/syllabus/vtu", payload)).data,
    listCollections: async (department) => (await api.get("/syllabus/collections", { params: { department } })).data,
    createCollection: async (payload) => (await api.post("/syllabus/collections", payload)).data,

    // Events & Grievances
    listEvents: async () => (await api.get("/community/events")).data,
    createEvent: async (payload) => (await api.post("/community/events", payload)).data,
    toggleEventRsvp: async (id) => (await api.post(`/community/events/${id}/register`)).data,
    listGrievances: async () => (await api.get("/community/grievances")).data,
    submitGrievance: async (payload) => (await api.post("/community/grievances", payload)).data,
    resolveGrievance: async (id, payload) => (await api.put(`/community/grievances/${id}`, payload)).data,

    // System Governance, Config, Backups & Predictive
    getConfig: async () => (await api.get("/system/config")).data,
    updateConfig: async (payload) => (await api.put("/system/config", payload)).data,
    listRoles: async () => (await api.get("/system/roles")).data,
    updateRolePerms: async (role, permissions) => (await api.put(`/system/roles/${role}`, { permissions })).data,
    listAuditLogs: async () => (await api.get("/system/audit-logs")).data,
    listBackups: async () => (await api.get("/system/backups")).data,
    createBackup: async () => (await api.post("/system/backups")).data,
    restoreBackup: async (filename) => (await api.post(`/system/backups/${filename}/restore`)).data,
    getPredictive: async () => (await api.get("/system/predictive")).data,
    triggerReminders: async () => (await api.post("/system/reminders/run")).data,
    getAdvancedReport: async (params = {}) => (await api.get("/system/reports", { params })).data,
};
