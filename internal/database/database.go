package database

import (
	"database/sql"
	"log"

	_ "github.com/mattn/go-sqlite3"
)

var DB *sql.DB

func Init(dbPath string) {
	var err error
	DB, err = sql.Open("sqlite3", dbPath+"?_journal_mode=WAL&_foreign_keys=on")
	if err != nil {
		log.Fatal("failed to open database:", err)
	}

	if err = DB.Ping(); err != nil {
		log.Fatal("failed to ping database:", err)
	}

	migrate()
}

func migrate() {
	queries := []string{
		`CREATE TABLE IF NOT EXISTS users (
			id INTEGER PRIMARY KEY AUTOINCREMENT,
			username TEXT UNIQUE NOT NULL,
			email TEXT UNIQUE,
			password_hash TEXT NOT NULL,
			role TEXT NOT NULL DEFAULT 'user',
			status TEXT NOT NULL DEFAULT 'active',
			created_at DATETIME DEFAULT CURRENT_TIMESTAMP
		)`,
		`CREATE TABLE IF NOT EXISTS channels (
			id INTEGER PRIMARY KEY AUTOINCREMENT,
			name TEXT UNIQUE NOT NULL,
			created_by INTEGER REFERENCES users(id),
			created_at DATETIME DEFAULT CURRENT_TIMESTAMP
		)`,
		`CREATE TABLE IF NOT EXISTS sessions (
			token TEXT PRIMARY KEY,
			user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
			user_email TEXT,
			role TEXT NOT NULL DEFAULT 'user',
			created_at DATETIME DEFAULT CURRENT_TIMESTAMP
		)`,
		`CREATE TABLE IF NOT EXISTS settings (
			key TEXT PRIMARY KEY,
			value TEXT NOT NULL,
			updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
		)`,
		`CREATE TABLE IF NOT EXISTS plan_orders (
			id INTEGER PRIMARY KEY AUTOINCREMENT,
			plan_key TEXT NOT NULL,
			capacity INTEGER NOT NULL,
			contact_name TEXT NOT NULL,
			contact_email TEXT NOT NULL,
			contact_phone TEXT,
			organization TEXT,
			status TEXT NOT NULL DEFAULT 'new',
			created_at DATETIME DEFAULT CURRENT_TIMESTAMP
		)`,
		`CREATE TABLE IF NOT EXISTS uploaded_files (
			id INTEGER PRIMARY KEY AUTOINCREMENT,
			original_name TEXT NOT NULL,
			stored_name TEXT NOT NULL,
			storage_path TEXT NOT NULL,
			mime_type TEXT,
			size INTEGER NOT NULL,
			room_key TEXT,
			room_name TEXT,
			sender_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
			sender_name TEXT,
			status TEXT NOT NULL DEFAULT 'uploaded',
			risk TEXT NOT NULL DEFAULT 'در انتظار بررسی',
			created_at DATETIME DEFAULT CURRENT_TIMESTAMP
		)`,
	}

	for _, q := range queries {
		if _, err := DB.Exec(q); err != nil {
			log.Fatal("migration failed:", err)
		}
	}

	addColumnIfMissing("users", "email", "ALTER TABLE users ADD COLUMN email TEXT")
	addColumnIfMissing("users", "role", "ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT 'user'")
	addColumnIfMissing("users", "status", "ALTER TABLE users ADD COLUMN status TEXT NOT NULL DEFAULT 'active'")
	addColumnIfMissing("sessions", "user_email", "ALTER TABLE sessions ADD COLUMN user_email TEXT")
	addColumnIfMissing("sessions", "role", "ALTER TABLE sessions ADD COLUMN role TEXT NOT NULL DEFAULT 'user'")
	addColumnIfMissing("plan_orders", "contact_phone", "ALTER TABLE plan_orders ADD COLUMN contact_phone TEXT")

	if _, err := DB.Exec("UPDATE users SET email = username WHERE email IS NULL OR email = ''"); err != nil {
		log.Fatal("migration failed:", err)
	}
}

func addColumnIfMissing(table, column, query string) {
	rows, err := DB.Query("PRAGMA table_info(" + table + ")")
	if err != nil {
		log.Fatal("migration failed:", err)
	}
	defer rows.Close()

	for rows.Next() {
		var cid int
		var name, dataType string
		var notNull, pk int
		var defaultValue any
		if err := rows.Scan(&cid, &name, &dataType, &notNull, &defaultValue, &pk); err != nil {
			log.Fatal("migration failed:", err)
		}
		if name == column {
			return
		}
	}
	if _, err := DB.Exec(query); err != nil {
		log.Fatal("migration failed:", err)
	}
}
