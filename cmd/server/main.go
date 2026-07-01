package main

import (
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"html/template"
	"io"
	"log"
	"net/http"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"time"

	"github.com/kidandcat/gondameet/internal/auth"
	"github.com/kidandcat/gondameet/internal/channel"
	"github.com/kidandcat/gondameet/internal/database"
	"github.com/kidandcat/gondameet/internal/signaling"
)

var templates map[string]*template.Template
var cacheBust = fmt.Sprintf("%d", time.Now().Unix())

func loadTemplates() map[string]*template.Template {
	layoutFile := filepath.Join("web", "templates", "layout.html")
	pages := []string{"home.html", "login.html", "register.html", "app.html", "admin.html"}
	t := make(map[string]*template.Template, len(pages))
	for _, page := range pages {
		t[page] = template.Must(template.ParseFiles(layoutFile, filepath.Join("web", "templates", page)))
	}
	return t
}

func main() {
	database.Init("gondameet.db")

	templates = loadTemplates()

	mux := http.NewServeMux()

	// Static files
	mux.Handle("/static/", http.StripPrefix("/static/", http.FileServer(http.Dir("web/static"))))

	// Auth routes
	mux.HandleFunc("/login", handleLogin)
	mux.HandleFunc("/register", handleRegister)
	mux.HandleFunc("/logout", handleLogout)
	mux.HandleFunc("/plans/order", handlePlanOrder)

	// App routes (auth required)
	mux.HandleFunc("/admin", requireAdmin(handleAdmin))
	mux.HandleFunc("/admin/api/users", requireAdmin(handleAdminUsers))
	mux.HandleFunc("/admin/api/users/", requireAdmin(handleAdminUser))
	mux.HandleFunc("/admin/api/settings", requireAdmin(handleAdminSettings))
	mux.HandleFunc("/admin/api/files", requireAdmin(handleAdminFiles))
	mux.HandleFunc("/admin/api/files/", requireAdmin(handleAdminFile))
	mux.HandleFunc("/files/upload", requireAuth(handleFileUpload))
	mux.HandleFunc("/files/download/", requireAuth(handleFileDownload))
	mux.HandleFunc("/app", requireAuth(handleApp))
	mux.HandleFunc("/channels", requireAuth(handleChannels))
	mux.HandleFunc("/channels/delete", requireAuth(handleDeleteChannel))
	mux.HandleFunc("/", handleHome)

	// WebSocket
	mux.HandleFunc("/ws", signaling.HandleWebSocket)

	addr := ":8090"
	log.Printf("Gondameet server starting on http://localhost%s", addr)
	log.Fatal(http.ListenAndServe(addr, mux))
}

func requireAuth(next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		user := auth.UserFromRequest(r)
		if user == nil {
			http.Redirect(w, r, "/login", http.StatusSeeOther)
			return
		}
		r.Header.Set("X-User-ID", strconv.FormatInt(user.ID, 10))
		r.Header.Set("X-Username", user.Username)
		r.Header.Set("X-User-Email", user.Email)
		r.Header.Set("X-User-Role", user.Role)
		next(w, r)
	}
}

func requireAdmin(next http.HandlerFunc) http.HandlerFunc {
	return requireAuth(func(w http.ResponseWriter, r *http.Request) {
		user := auth.UserFromRequest(r)
		if user == nil || user.Role != "admin" {
			http.Error(w, "forbidden", http.StatusForbidden)
			return
		}
		next(w, r)
	})
}

func handleLogin(w http.ResponseWriter, r *http.Request) {
	if r.Method == http.MethodGet {
		if user := auth.UserFromRequest(r); user != nil {
			redirectAuthenticated(w, r, user)
			return
		}
		templates["login.html"].ExecuteTemplate(w, "layout.html", nil)
		return
	}

	email := r.FormValue("email")
	password := r.FormValue("password")

	user, err := auth.Login(email, password)
	if err != nil {
		templates["login.html"].ExecuteTemplate(w, "layout.html", map[string]string{"Error": "ایمیل یا رمز عبور درست نیست"})
		return
	}

	token, err := auth.CreateSession(user)
	if err != nil {
		templates["login.html"].ExecuteTemplate(w, "layout.html", map[string]string{"Error": "Something went wrong"})
		return
	}

	http.SetCookie(w, &http.Cookie{
		Name:     "session",
		Value:    token,
		Path:     "/",
		HttpOnly: true,
		SameSite: http.SameSiteLaxMode,
		MaxAge:   86400 * 30,
	})
	redirectAuthenticated(w, r, user)
}

func handleRegister(w http.ResponseWriter, r *http.Request) {
	if r.Method == http.MethodGet {
		if auth.UserFromRequest(r) != nil {
			http.Redirect(w, r, "/app", http.StatusSeeOther)
			return
		}
		templates["register.html"].ExecuteTemplate(w, "layout.html", nil)
		return
	}

	email := r.FormValue("email")
	password := r.FormValue("password")

	if len(email) < 5 || len(password) < 4 {
		templates["register.html"].ExecuteTemplate(w, "layout.html", map[string]string{"Error": "ایمیل معتبر و رمز عبور حداقل ۴ کاراکتری لازم است"})
		return
	}

	user, err := auth.Register(email, password)
	if err != nil {
		templates["register.html"].ExecuteTemplate(w, "layout.html", map[string]string{"Error": "این ایمیل قبلاً ثبت شده است"})
		return
	}

	token, err := auth.CreateSession(user)
	if err != nil {
		templates["register.html"].ExecuteTemplate(w, "layout.html", map[string]string{"Error": "Something went wrong"})
		return
	}

	http.SetCookie(w, &http.Cookie{
		Name:     "session",
		Value:    token,
		Path:     "/",
		HttpOnly: true,
		SameSite: http.SameSiteLaxMode,
		MaxAge:   86400 * 30,
	})
	http.Redirect(w, r, "/app", http.StatusSeeOther)
}

func redirectAuthenticated(w http.ResponseWriter, r *http.Request, user *auth.User) {
	if user.Role == "admin" {
		http.Redirect(w, r, "/admin", http.StatusSeeOther)
		return
	}
	http.Redirect(w, r, "/app", http.StatusSeeOther)
}

func handleHome(w http.ResponseWriter, r *http.Request) {
	if r.URL.Path != "/" {
		http.NotFound(w, r)
		return
	}
	templates["home.html"].ExecuteTemplate(w, "layout.html", map[string]any{
		"User": auth.UserFromRequest(r),
	})
}

func handlePlanOrder(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "method not allowed", http.StatusMethodNotAllowed)
		return
	}

	planKey := strings.TrimSpace(r.FormValue("plan"))
	contactName := strings.TrimSpace(r.FormValue("name"))
	contactEmail := strings.TrimSpace(strings.ToLower(r.FormValue("email")))
	contactPhone := strings.TrimSpace(r.FormValue("phone"))
	organization := strings.TrimSpace(r.FormValue("organization"))
	capacity, _ := strconv.Atoi(r.FormValue("capacity"))

	if !validPlan(planKey) || contactName == "" || contactEmail == "" || contactPhone == "" {
		http.Redirect(w, r, "/?order=invalid", http.StatusSeeOther)
		return
	}
	capacity = normalizePlanCapacity(planKey, capacity)

	_, err := database.DB.Exec(
		"INSERT INTO plan_orders (plan_key, capacity, contact_name, contact_email, contact_phone, organization) VALUES (?, ?, ?, ?, ?, ?)",
		planKey,
		capacity,
		contactName,
		contactEmail,
		contactPhone,
		organization,
	)
	if err != nil {
		http.Redirect(w, r, "/?order=failed", http.StatusSeeOther)
		return
	}

	http.Redirect(w, r, "/?order=ok", http.StatusSeeOther)
}

func validPlan(planKey string) bool {
	return planKey == "team" || planKey == "business" || planKey == "enterprise"
}

func normalizePlanCapacity(planKey string, capacity int) int {
	minCapacity := map[string]int{"team": 25, "business": 100, "enterprise": 300}[planKey]
	maxCapacity := map[string]int{"team": 50, "business": 250, "enterprise": 1000}[planKey]
	if capacity < minCapacity {
		return minCapacity
	}
	if capacity > maxCapacity {
		return maxCapacity
	}
	return capacity
}

func handleLogout(w http.ResponseWriter, r *http.Request) {
	if cookie, err := r.Cookie("session"); err == nil {
		auth.DeleteSession(cookie.Value)
	}
	http.SetCookie(w, &http.Cookie{
		Name:     "session",
		Value:    "",
		Path:     "/",
		HttpOnly: true,
		MaxAge:   -1,
		Expires:  time.Unix(0, 0),
	})
	http.Redirect(w, r, "/login", http.StatusSeeOther)
}

func handleApp(w http.ResponseWriter, r *http.Request) {
	if r.URL.Path != "/app" {
		http.NotFound(w, r)
		return
	}

	user := auth.UserFromRequest(r)
	channels, _ := channel.List()

	data := map[string]any{
		"User":      user,
		"Channels":  channels,
		"CacheBust": cacheBust,
	}
	templates["app.html"].ExecuteTemplate(w, "layout.html", data)
}

func handleAdmin(w http.ResponseWriter, r *http.Request) {
	if r.URL.Path != "/admin" {
		http.NotFound(w, r)
		return
	}
	activeUsers, _ := auth.CountActiveUsers()
	templates["admin.html"].ExecuteTemplate(w, "layout.html", map[string]any{
		"User":        auth.UserFromRequest(r),
		"ActiveUsers": activeUsers,
	})
}

type adminUserPayload struct {
	Username string `json:"username"`
	Email    string `json:"email"`
	Password string `json:"password"`
	Role     string `json:"role"`
	Status   string `json:"status"`
}

type adminSettingsPayload struct {
	BrandName  string `json:"brand_name"`
	ThemeColor string `json:"theme_color"`
}

type uploadedFile struct {
	ID           int64  `json:"id"`
	OriginalName string `json:"original_name"`
	MimeType     string `json:"mime_type"`
	Size         int64  `json:"size"`
	RoomKey      string `json:"room_key"`
	RoomName     string `json:"room_name"`
	SenderID     int64  `json:"sender_id"`
	SenderName   string `json:"sender_name"`
	Status       string `json:"status"`
	Risk         string `json:"risk"`
	CreatedAt    string `json:"created_at"`
	DownloadURL  string `json:"download_url"`
}

func handleAdminUsers(w http.ResponseWriter, r *http.Request) {
	switch r.Method {
	case http.MethodGet:
		users, err := auth.ListUsers()
		if err != nil {
			writeJSONError(w, http.StatusInternalServerError, "users unavailable")
			return
		}
		writeJSON(w, http.StatusOK, map[string]any{"users": users})
	case http.MethodPost:
		var payload adminUserPayload
		if err := json.NewDecoder(r.Body).Decode(&payload); err != nil {
			writeJSONError(w, http.StatusBadRequest, "invalid json")
			return
		}
		user, err := auth.AdminCreateUser(payload.Email, payload.Password, payload.Role, payload.Status)
		if err != nil {
			writeJSONError(w, http.StatusBadRequest, "user could not be created")
			return
		}
		writeJSON(w, http.StatusCreated, map[string]any{"user": user})
	default:
		writeJSONError(w, http.StatusMethodNotAllowed, "method not allowed")
	}
}

func handleAdminUser(w http.ResponseWriter, r *http.Request) {
	idStr := strings.TrimPrefix(r.URL.Path, "/admin/api/users/")
	id, err := strconv.ParseInt(idStr, 10, 64)
	if err != nil || id <= 0 {
		writeJSONError(w, http.StatusBadRequest, "invalid user id")
		return
	}

	currentUser := auth.UserFromRequest(r)
	switch r.Method {
	case http.MethodPut:
		var payload adminUserPayload
		if err := json.NewDecoder(r.Body).Decode(&payload); err != nil {
			writeJSONError(w, http.StatusBadRequest, "invalid json")
			return
		}
		user, err := auth.AdminUpdateUser(id, payload.Username, payload.Email, payload.Role, payload.Status)
		if err != nil {
			writeJSONError(w, http.StatusBadRequest, "user could not be updated")
			return
		}
		writeJSON(w, http.StatusOK, map[string]any{"user": user})
	case http.MethodDelete:
		if currentUser != nil && currentUser.ID == id {
			writeJSONError(w, http.StatusBadRequest, "you cannot delete your own account")
			return
		}
		if err := auth.AdminDeleteUser(id); err != nil {
			writeJSONError(w, http.StatusBadRequest, "user could not be deleted")
			return
		}
		writeJSON(w, http.StatusOK, map[string]any{"ok": true})
	default:
		writeJSONError(w, http.StatusMethodNotAllowed, "method not allowed")
	}
}

func handleAdminSettings(w http.ResponseWriter, r *http.Request) {
	switch r.Method {
	case http.MethodGet:
		writeJSON(w, http.StatusOK, map[string]any{"settings": readAdminSettings()})
	case http.MethodPost:
		var payload adminSettingsPayload
		if err := json.NewDecoder(r.Body).Decode(&payload); err != nil {
			writeJSONError(w, http.StatusBadRequest, "invalid json")
			return
		}
		payload.BrandName = strings.TrimSpace(payload.BrandName)
		payload.ThemeColor = strings.TrimSpace(payload.ThemeColor)
		if payload.BrandName == "" {
			payload.BrandName = "Gondameet"
		}
		if !isHexColor(payload.ThemeColor) {
			payload.ThemeColor = "#7c5cfc"
		}
		saveSetting("brand_name", payload.BrandName)
		saveSetting("theme_color", payload.ThemeColor)
		writeJSON(w, http.StatusOK, map[string]any{"settings": payload})
	default:
		writeJSONError(w, http.StatusMethodNotAllowed, "method not allowed")
	}
}

func handleFileUpload(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		writeJSONError(w, http.StatusMethodNotAllowed, "method not allowed")
		return
	}

	user := auth.UserFromRequest(r)
	if user == nil {
		writeJSONError(w, http.StatusUnauthorized, "unauthorized")
		return
	}

	r.Body = http.MaxBytesReader(w, r.Body, 25<<20)
	if err := r.ParseMultipartForm(25 << 20); err != nil {
		writeJSONError(w, http.StatusBadRequest, "file is too large or invalid")
		return
	}

	file, header, err := r.FormFile("file")
	if err != nil {
		writeJSONError(w, http.StatusBadRequest, "file is required")
		return
	}
	defer file.Close()

	if err := os.MkdirAll(filepath.Join("data", "uploads"), 0750); err != nil {
		writeJSONError(w, http.StatusInternalServerError, "storage unavailable")
		return
	}

	originalName := sanitizeFileName(header.Filename)
	storedName := randomHex(16) + filepath.Ext(originalName)
	storagePath := filepath.Join("data", "uploads", storedName)
	dst, err := os.OpenFile(storagePath, os.O_CREATE|os.O_EXCL|os.O_WRONLY, 0640)
	if err != nil {
		writeJSONError(w, http.StatusInternalServerError, "could not store file")
		return
	}
	size, copyErr := io.Copy(dst, file)
	closeErr := dst.Close()
	if copyErr != nil || closeErr != nil {
		os.Remove(storagePath)
		writeJSONError(w, http.StatusInternalServerError, "could not store file")
		return
	}

	mimeType := header.Header.Get("Content-Type")
	roomKey := strings.TrimSpace(r.FormValue("room_key"))
	roomName := strings.TrimSpace(r.FormValue("room_name"))
	if roomName == "" {
		roomName = roomKey
	}
	risk := fileRiskLabel(originalName, mimeType, size)

	res, err := database.DB.Exec(`
		INSERT INTO uploaded_files
			(original_name, stored_name, storage_path, mime_type, size, room_key, room_name, sender_id, sender_name, risk)
		VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
	`, originalName, storedName, storagePath, mimeType, size, roomKey, roomName, user.ID, user.Username, risk)
	if err != nil {
		os.Remove(storagePath)
		writeJSONError(w, http.StatusInternalServerError, "could not register file")
		return
	}

	id, _ := res.LastInsertId()
	writeJSON(w, http.StatusCreated, map[string]any{
		"file": uploadedFile{
			ID:           id,
			OriginalName: originalName,
			MimeType:     mimeType,
			Size:         size,
			RoomKey:      roomKey,
			RoomName:     roomName,
			SenderID:     user.ID,
			SenderName:   user.Username,
			Status:       "uploaded",
			Risk:         risk,
			DownloadURL:  fmt.Sprintf("/files/download/%d", id),
		},
	})
}

func handleFileDownload(w http.ResponseWriter, r *http.Request) {
	id, err := parseIDFromPrefix(r.URL.Path, "/files/download/")
	if err != nil {
		http.NotFound(w, r)
		return
	}

	file, storagePath, err := getUploadedFile(id)
	if err != nil {
		http.NotFound(w, r)
		return
	}
	if file.MimeType != "" {
		w.Header().Set("Content-Type", file.MimeType)
	}
	w.Header().Set("Content-Disposition", fmt.Sprintf("inline; filename=%q", file.OriginalName))
	http.ServeFile(w, r, storagePath)
}

func handleAdminFiles(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		writeJSONError(w, http.StatusMethodNotAllowed, "method not allowed")
		return
	}
	files, err := listUploadedFiles()
	if err != nil {
		writeJSONError(w, http.StatusInternalServerError, "files unavailable")
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"files": files})
}

func handleAdminFile(w http.ResponseWriter, r *http.Request) {
	id, err := parseIDFromPrefix(r.URL.Path, "/admin/api/files/")
	if err != nil {
		writeJSONError(w, http.StatusBadRequest, "invalid file id")
		return
	}
	if r.Method != http.MethodDelete {
		writeJSONError(w, http.StatusMethodNotAllowed, "method not allowed")
		return
	}

	_, storagePath, err := getUploadedFile(id)
	if err != nil {
		writeJSONError(w, http.StatusNotFound, "file not found")
		return
	}
	if _, err := database.DB.Exec("DELETE FROM uploaded_files WHERE id = ?", id); err != nil {
		writeJSONError(w, http.StatusInternalServerError, "could not delete file")
		return
	}
	os.Remove(storagePath)
	writeJSON(w, http.StatusOK, map[string]any{"ok": true})
}

func listUploadedFiles() ([]uploadedFile, error) {
	rows, err := database.DB.Query(`
		SELECT id, original_name, COALESCE(mime_type, ''), size, COALESCE(room_key, ''), COALESCE(room_name, ''),
			COALESCE(sender_id, 0), COALESCE(sender_name, ''), status, risk, COALESCE(created_at, '')
		FROM uploaded_files
		ORDER BY created_at DESC, id DESC
	`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	files := []uploadedFile{}
	for rows.Next() {
		var file uploadedFile
		if err := rows.Scan(&file.ID, &file.OriginalName, &file.MimeType, &file.Size, &file.RoomKey, &file.RoomName, &file.SenderID, &file.SenderName, &file.Status, &file.Risk, &file.CreatedAt); err != nil {
			return nil, err
		}
		file.DownloadURL = fmt.Sprintf("/files/download/%d", file.ID)
		files = append(files, file)
	}
	return files, rows.Err()
}

func getUploadedFile(id int64) (uploadedFile, string, error) {
	var file uploadedFile
	var storagePath string
	err := database.DB.QueryRow(`
		SELECT id, original_name, storage_path, COALESCE(mime_type, ''), size, COALESCE(room_key, ''), COALESCE(room_name, ''),
			COALESCE(sender_id, 0), COALESCE(sender_name, ''), status, risk, COALESCE(created_at, '')
		FROM uploaded_files
		WHERE id = ?
	`, id).Scan(&file.ID, &file.OriginalName, &storagePath, &file.MimeType, &file.Size, &file.RoomKey, &file.RoomName, &file.SenderID, &file.SenderName, &file.Status, &file.Risk, &file.CreatedAt)
	file.DownloadURL = fmt.Sprintf("/files/download/%d", file.ID)
	return file, storagePath, err
}

func readAdminSettings() adminSettingsPayload {
	settings := adminSettingsPayload{BrandName: "Gondameet", ThemeColor: "#7c5cfc"}
	rows, err := database.DB.Query("SELECT key, value FROM settings WHERE key IN ('brand_name', 'theme_color')")
	if err != nil {
		return settings
	}
	defer rows.Close()

	for rows.Next() {
		var key, value string
		if err := rows.Scan(&key, &value); err != nil {
			continue
		}
		switch key {
		case "brand_name":
			if value != "" {
				settings.BrandName = value
			}
		case "theme_color":
			if isHexColor(value) {
				settings.ThemeColor = value
			}
		}
	}
	return settings
}

func saveSetting(key, value string) {
	database.DB.Exec(`
		INSERT INTO settings (key, value, updated_at)
		VALUES (?, ?, CURRENT_TIMESTAMP)
		ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = CURRENT_TIMESTAMP
	`, key, value)
}

func isHexColor(value string) bool {
	if len(value) != 7 || value[0] != '#' {
		return false
	}
	for _, ch := range value[1:] {
		if !((ch >= '0' && ch <= '9') || (ch >= 'a' && ch <= 'f') || (ch >= 'A' && ch <= 'F')) {
			return false
		}
	}
	return true
}

func parseIDFromPrefix(path, prefix string) (int64, error) {
	idStr := strings.TrimPrefix(path, prefix)
	idStr = strings.Trim(strings.Split(idStr, "/")[0], " ")
	id, err := strconv.ParseInt(idStr, 10, 64)
	if err != nil || id <= 0 {
		return 0, fmt.Errorf("invalid id")
	}
	return id, nil
}

func sanitizeFileName(name string) string {
	name = filepath.Base(strings.TrimSpace(name))
	if name == "." || name == string(filepath.Separator) || name == "" {
		return "file"
	}
	replacer := strings.NewReplacer("/", "_", "\\", "_", "\x00", "", ":", "_")
	return replacer.Replace(name)
}

func randomHex(size int) string {
	b := make([]byte, size)
	if _, err := rand.Read(b); err != nil {
		return fmt.Sprintf("%d", time.Now().UnixNano())
	}
	return hex.EncodeToString(b)
}

func fileRiskLabel(name, mimeType string, size int64) string {
	ext := strings.ToLower(filepath.Ext(name))
	if size > 10<<20 {
		return "نیازمند بررسی: حجم بالا"
	}
	switch ext {
	case ".exe", ".bat", ".cmd", ".sh", ".js", ".msi", ".scr":
		return "پرخطر: فایل اجرایی"
	}
	if strings.HasPrefix(mimeType, "image/") || mimeType == "application/pdf" || strings.HasPrefix(mimeType, "text/") {
		return "کم"
	}
	return "نیازمند بررسی"
}

func writeJSON(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(payload)
}

func writeJSONError(w http.ResponseWriter, status int, message string) {
	writeJSON(w, status, map[string]string{"error": message})
}

func handleChannels(w http.ResponseWriter, r *http.Request) {
	user := auth.UserFromRequest(r)

	if r.Method == http.MethodPost {
		name := r.FormValue("name")
		if name != "" {
			channel.Create(name, user.ID)
		}
	}

	channels, _ := channel.List()
	data := map[string]any{
		"User":     user,
		"Channels": channels,
	}

	// Return just the channel list partial for HTMX
	templates["app.html"].ExecuteTemplate(w, "channel-list", data)
}

func handleDeleteChannel(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "method not allowed", http.StatusMethodNotAllowed)
		return
	}

	idStr := r.FormValue("id")
	id, err := strconv.ParseInt(idStr, 10, 64)
	if err != nil {
		http.Error(w, "invalid id", http.StatusBadRequest)
		return
	}

	channel.Delete(id)

	user := auth.UserFromRequest(r)
	channels, _ := channel.List()
	data := map[string]any{
		"User":     user,
		"Channels": channels,
	}
	templates["app.html"].ExecuteTemplate(w, "channel-list", data)
}
