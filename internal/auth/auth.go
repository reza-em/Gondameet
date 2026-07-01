package auth

import (
	"crypto/rand"
	"database/sql"
	"encoding/hex"
	"errors"
	"net/http"
	"os"
	"strings"

	"github.com/kidandcat/gondameet/internal/database"
	"golang.org/x/crypto/bcrypt"
)

type User struct {
	ID        int64  `json:"id"`
	Username  string `json:"username"`
	Email     string `json:"email"`
	Role      string `json:"role"`
	Status    string `json:"status,omitempty"`
	CreatedAt string `json:"created_at,omitempty"`
}

var (
	ErrUserExists  = errors.New("email already taken")
	ErrInvalidAuth = errors.New("invalid email or password")
)

func Register(email, password string) (*User, error) {
	email = strings.TrimSpace(strings.ToLower(email))
	hash, err := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)
	if err != nil {
		return nil, err
	}

	username := displayNameFromEmail(email)
	res, err := database.DB.Exec(
		"INSERT INTO users (username, email, password_hash, role) VALUES (?, ?, ?, 'user')",
		username,
		email,
		string(hash),
	)
	if err != nil {
		return nil, ErrUserExists
	}

	id, _ := res.LastInsertId()
	return &User{ID: id, Username: username, Email: email, Role: "user"}, nil
}

func ListUsers() ([]User, error) {
	rows, err := database.DB.Query(`
		SELECT id, username, email, role, COALESCE(status, 'active'), COALESCE(created_at, '')
		FROM users
		ORDER BY created_at DESC, id DESC
	`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	users := []User{}
	for rows.Next() {
		var user User
		if err := rows.Scan(&user.ID, &user.Username, &user.Email, &user.Role, &user.Status, &user.CreatedAt); err != nil {
			return nil, err
		}
		users = append(users, user)
	}
	return users, rows.Err()
}

func CountActiveUsers() (int, error) {
	var count int
	err := database.DB.QueryRow(`
		SELECT COUNT(DISTINCT s.user_id)
		FROM sessions s
		JOIN users u ON u.id = s.user_id
		WHERE COALESCE(u.status, 'active') = 'active'
	`).Scan(&count)
	return count, err
}

func AdminCreateUser(email, password, role, status string) (*User, error) {
	email = strings.TrimSpace(strings.ToLower(email))
	if password == "" {
		password = "changeme123"
	}
	role = normalizeRole(role)
	status = normalizeStatus(status)

	hash, err := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)
	if err != nil {
		return nil, err
	}

	username := displayNameFromEmail(email)
	res, err := database.DB.Exec(
		"INSERT INTO users (username, email, password_hash, role, status) VALUES (?, ?, ?, ?, ?)",
		username,
		email,
		string(hash),
		role,
		status,
	)
	if err != nil {
		return nil, err
	}
	id, _ := res.LastInsertId()
	return &User{ID: id, Username: username, Email: email, Role: role, Status: status}, nil
}

func AdminUpdateUser(id int64, username, email, role, status string) (*User, error) {
	username = strings.TrimSpace(username)
	email = strings.TrimSpace(strings.ToLower(email))
	role = normalizeRole(role)
	status = normalizeStatus(status)
	if username == "" {
		username = displayNameFromEmail(email)
	}

	_, err := database.DB.Exec(
		"UPDATE users SET username = ?, email = ?, role = ?, status = ? WHERE id = ?",
		username,
		email,
		role,
		status,
		id,
	)
	if err != nil {
		return nil, err
	}

	var user User
	err = database.DB.QueryRow(`
		SELECT id, username, email, role, COALESCE(status, 'active'), COALESCE(created_at, '')
		FROM users WHERE id = ?
	`, id).Scan(&user.ID, &user.Username, &user.Email, &user.Role, &user.Status, &user.CreatedAt)
	if err != nil {
		return nil, err
	}
	return &user, nil
}

func AdminDeleteUser(id int64) error {
	_, err := database.DB.Exec("DELETE FROM users WHERE id = ?", id)
	return err
}

func Login(email, password string) (*User, error) {
	loadDotEnv()
	email = strings.TrimSpace(strings.ToLower(email))
	if isEnvAdmin(email, password) {
		return ensureEnvAdmin(email, password)
	}

	var user User
	var hash string
	err := database.DB.QueryRow("SELECT id, username, email, role, COALESCE(status, 'active'), password_hash FROM users WHERE email = ?", email).
		Scan(&user.ID, &user.Username, &user.Email, &user.Role, &user.Status, &hash)
	if err != nil {
		return nil, ErrInvalidAuth
	}
	if user.Status == "blocked" {
		return nil, ErrInvalidAuth
	}

	if err := bcrypt.CompareHashAndPassword([]byte(hash), []byte(password)); err != nil {
		return nil, ErrInvalidAuth
	}

	return &user, nil
}

func CreateSession(user *User) (string, error) {
	b := make([]byte, 32)
	if _, err := rand.Read(b); err != nil {
		return "", err
	}
	token := hex.EncodeToString(b)

	_, err := database.DB.Exec(
		"INSERT INTO sessions (token, user_id, user_email, role) VALUES (?, ?, ?, ?)",
		token,
		user.ID,
		user.Email,
		user.Role,
	)
	if err != nil {
		return "", err
	}

	return token, nil
}

func DeleteSession(token string) {
	database.DB.Exec("DELETE FROM sessions WHERE token = ?", token)
}

func UserFromRequest(r *http.Request) *User {
	cookie, err := r.Cookie("session")
	if err != nil {
		return nil
	}
	return UserFromToken(cookie.Value)
}

func UserFromToken(token string) *User {
	var user User
	err := database.DB.QueryRow(
		"SELECT u.id, u.username, u.email, COALESCE(s.role, u.role, 'user'), COALESCE(u.status, 'active') FROM users u JOIN sessions s ON s.user_id = u.id WHERE s.token = ?", token,
	).Scan(&user.ID, &user.Username, &user.Email, &user.Role, &user.Status)
	if err != nil {
		if !errors.Is(err, sql.ErrNoRows) {
			return nil
		}
		return nil
	}
	if user.Status == "blocked" {
		return nil
	}
	return &user
}

func isEnvAdmin(email, password string) bool {
	adminEmail := strings.TrimSpace(strings.ToLower(os.Getenv("ADMIN_EMAIL")))
	adminPassword := os.Getenv("ADMIN_PASSWORD")
	return adminEmail != "" && adminPassword != "" && email == adminEmail && password == adminPassword
}

func ensureEnvAdmin(email, password string) (*User, error) {
	role := os.Getenv("ADMIN_ROLE")
	if role == "" {
		role = "admin"
	}

	var user User
	err := database.DB.QueryRow("SELECT id, username, email, role FROM users WHERE email = ?", email).
		Scan(&user.ID, &user.Username, &user.Email, &user.Role)
	if err == nil {
		if user.Role != role {
			database.DB.Exec("UPDATE users SET role = ? WHERE id = ?", role, user.ID)
			user.Role = role
		}
		return &user, nil
	}

	hash, err := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)
	if err != nil {
		return nil, err
	}
	username := displayNameFromEmail(email)
	res, err := database.DB.Exec(
		"INSERT INTO users (username, email, password_hash, role) VALUES (?, ?, ?, ?)",
		username,
		email,
		string(hash),
		role,
	)
	if err != nil {
		return nil, err
	}
	id, _ := res.LastInsertId()
	return &User{ID: id, Username: username, Email: email, Role: role}, nil
}

func displayNameFromEmail(email string) string {
	name := strings.Split(email, "@")[0]
	if name == "" {
		return email
	}
	return name
}

func normalizeRole(role string) string {
	role = strings.TrimSpace(strings.ToLower(role))
	if role == "admin" {
		return "admin"
	}
	return "user"
}

func normalizeStatus(status string) string {
	status = strings.TrimSpace(strings.ToLower(status))
	if status == "blocked" {
		return "blocked"
	}
	return "active"
}

func loadDotEnv() {
	data, err := os.ReadFile(".env")
	if err != nil {
		return
	}
	for _, line := range strings.Split(string(data), "\n") {
		line = strings.TrimSpace(line)
		if line == "" || strings.HasPrefix(line, "#") || !strings.Contains(line, "=") {
			continue
		}
		parts := strings.SplitN(line, "=", 2)
		key := strings.TrimSpace(parts[0])
		value := strings.Trim(strings.TrimSpace(parts[1]), `"'`)
		if os.Getenv(key) == "" {
			os.Setenv(key, value)
		}
	}
}
