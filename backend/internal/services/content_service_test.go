package services

import (
	"regexp"
	"testing"
	"time"

	"github.com/DATA-DOG/go-sqlmock"
	"github.com/example/movie-tracker-backend/internal/models"
	"github.com/example/movie-tracker-backend/internal/repositories"
	"github.com/stretchr/testify/assert"
	"gorm.io/driver/postgres"
	"gorm.io/gorm"
)
func newMockContentService(t *testing.T) (*ContentService, sqlmock.Sqlmock) {
	db, mock, err := sqlmock.New()
	assert.NoError(t, err)
	dialector := postgres.New(postgres.Config{
		Conn:       db,
		DriverName: "postgres",
	})
	gormDB, err := gorm.Open(dialector, &gorm.Config{})
	assert.NoError(t, err)
	ucRepo := repositories.NewUserContentRepository(gormDB)
	svc := NewContentService(ucRepo, "")
	return svc, mock
}
func TestAddUserContent_Success(t *testing.T) {
	svc, mock := newMockContentService(t)
	mock.ExpectQuery(regexp.QuoteMeta(
		`SELECT * FROM "user_contents" WHERE user_id = $1 AND content_type = $2 AND content_id = $3 ORDER BY "user_contents"."id" LIMIT $4`,
	)).WithArgs(uint(1), models.ContentTypeMovie, uint(42), 1).
		WillReturnRows(sqlmock.NewRows(nil))
	mock.ExpectBegin()
	mock.ExpectQuery(regexp.QuoteMeta(
		`INSERT INTO "user_contents"`,
	)).WithArgs(
		uint(1),            
		models.ContentTypeMovie, 
		uint(42),            
		models.StatusPlanned,  
		0,                    
		"",                    
		sqlmock.AnyArg(),     
		sqlmock.AnyArg(),      
	).WillReturnRows(sqlmock.NewRows([]string{"id"}).AddRow(1))
	mock.ExpectCommit()
	item, err := svc.AddUserContent(1, models.ContentTypeMovie, 42, models.StatusPlanned, 0, "")
	assert.NoError(t, err)
	assert.NotNil(t, item)
	assert.Equal(t, uint(42), item.ContentID)
	assert.Equal(t, models.ContentTypeMovie, item.ContentType)
	assert.Equal(t, models.StatusPlanned, item.Status)
	assert.NoError(t, mock.ExpectationsWereMet())
}
func TestAddUserContent_Duplicate(t *testing.T) {
	svc, mock := newMockContentService(t)
	cols := []string{"id", "user_id", "content_type", "content_id", "status", "rating", "review", "created_at", "updated_at"}
	mock.ExpectQuery(regexp.QuoteMeta(
		`SELECT * FROM "user_contents" WHERE user_id = $1 AND content_type = $2 AND content_id = $3 ORDER BY "user_contents"."id" LIMIT $4`,
	)).WithArgs(uint(1), models.ContentTypeMovie, uint(42), 1).
		WillReturnRows(sqlmock.NewRows(cols).AddRow(
			1, 1, "movie", 42, "planned", 0, "", time.Now(), time.Now(),
		))
	item, err := svc.AddUserContent(1, models.ContentTypeMovie, 42, models.StatusPlanned, 0, "")
	assert.Error(t, err)
	assert.Nil(t, item)
	assert.Contains(t, err.Error(), "уже в библиотеке")
	assert.NoError(t, mock.ExpectationsWereMet())
}
