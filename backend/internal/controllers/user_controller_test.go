package controllers
import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"regexp"
	"testing"
	"time"
	"github.com/DATA-DOG/go-sqlmock"
	"github.com/example/movie-tracker-backend/internal/repositories"
	"github.com/example/movie-tracker-backend/internal/services"
	"github.com/gin-gonic/gin"
	"github.com/stretchr/testify/assert"
	"gorm.io/driver/postgres"
	"gorm.io/gorm"
)
func setupTestRouter(t *testing.T) (*gin.Engine, sqlmock.Sqlmock) {
	gin.SetMode(gin.TestMode)
	db, mock, err := sqlmock.New()
	assert.NoError(t, err)
	dialector := postgres.New(postgres.Config{
		Conn:       db,
		DriverName: "postgres",
	})
	gormDB, err := gorm.Open(dialector, &gorm.Config{})
	assert.NoError(t, err)
	ucRepo := repositories.NewUserContentRepository(gormDB)
	contentService := services.NewContentService(ucRepo, "")
	analyticsService := services.NewAnalyticsService(ucRepo)
	recommendationService := services.NewRecommendationService(ucRepo)
	uc := NewUserController(contentService, analyticsService, recommendationService)
	router := gin.New()
	router.Use(func(c *gin.Context) {
		c.Set("user_id", uint(1))
		c.Next()
	})
	router.GET("/api/user/statistics", uc.GetStatistics)
	return router, mock
}
func TestGetStatistics_Success(t *testing.T) {
	router, mock := setupTestRouter(t)
	now := time.Date(2025, 3, 15, 10, 0, 0, 0, time.UTC)
	cols := []string{"id", "user_id", "content_type", "content_id", "status", "rating", "review", "created_at", "updated_at"}
	mock.ExpectQuery(regexp.QuoteMeta(
		`SELECT * FROM "user_contents" WHERE user_id = $1`,
	)).WithArgs(uint(1)).WillReturnRows(
		sqlmock.NewRows(cols).
			AddRow(1, 1, "movie", 100, "watched", 9, "", now, now).
			AddRow(2, 1, "movie", 101, "watched", 7, "", now, now),
	)
	w := httptest.NewRecorder()
	req, _ := http.NewRequest("GET", "/api/user/statistics", nil)
	router.ServeHTTP(w, req)
	assert.Equal(t, http.StatusOK, w.Code)
	var body map[string]interface{}
	err := json.Unmarshal(w.Body.Bytes(), &body)
	assert.NoError(t, err)
	assert.Contains(t, body, "total_watched")
	assert.Contains(t, body, "total_items")
	assert.Contains(t, body, "average_rating")
	assert.Contains(t, body, "by_genre")
	assert.Contains(t, body, "rating_histogram")
	assert.EqualValues(t, 2, body["total_watched"])
	assert.EqualValues(t, 2, body["total_items"])
	assert.InDelta(t, 8.0, body["average_rating"], 0.001)
	assert.NoError(t, mock.ExpectationsWereMet())
}
func TestGetStatistics_DBError(t *testing.T) {
	router, mock := setupTestRouter(t)
	mock.ExpectQuery(regexp.QuoteMeta(
		`SELECT * FROM "user_contents" WHERE user_id = $1`,
	)).WithArgs(uint(1)).WillReturnError(gorm.ErrInvalidDB)
	w := httptest.NewRecorder()
	req, _ := http.NewRequest("GET", "/api/user/statistics", nil)
	router.ServeHTTP(w, req)
	assert.Equal(t, http.StatusInternalServerError, w.Code)
	var body map[string]interface{}
	err := json.Unmarshal(w.Body.Bytes(), &body)
	assert.NoError(t, err)
	assert.Contains(t, body, "error")
	assert.NoError(t, mock.ExpectationsWereMet())
}
