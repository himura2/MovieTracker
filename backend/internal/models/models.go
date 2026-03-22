package models

import "time"
type User struct {
	ID           uint      `gorm:"primaryKey" json:"id"`
	Email        string    `gorm:"uniqueIndex;not null" json:"email"`
	PasswordHash string    `gorm:"not null" json:"-"`
	CreatedAt    time.Time `json:"created_at"`
}
type UserContentType string
const (
	ContentTypeMovie  UserContentType = "movie"
	ContentTypeSeries UserContentType = "series"
)
type UserContentStatus string
const (
	StatusPlanned  UserContentStatus = "planned"
	StatusWatching UserContentStatus = "watching"
	StatusWatched  UserContentStatus = "watched"
	StatusDropped  UserContentStatus = "dropped"
)
type UserContent struct {
	ID          uint              `gorm:"primaryKey" json:"id"`
	UserID      uint              `gorm:"uniqueIndex:idx_user_content;not null" json:"user_id"`
	ContentType UserContentType   `gorm:"type:varchar(10);uniqueIndex:idx_user_content;not null" json:"content_type"`
	ContentID   uint              `gorm:"uniqueIndex:idx_user_content;not null" json:"content_id"`
	Status      UserContentStatus `gorm:"type:varchar(10);not null" json:"status"`
	Rating      int               `json:"rating"`
	Review      string            `json:"review"`
	CreatedAt   time.Time         `json:"created_at"`
	UpdatedAt   time.Time         `json:"updated_at"`
}
