package services
import (
	"regexp"
	"testing"
	"time"
	"github.com/DATA-DOG/go-sqlmock"
	"github.com/example/movie-tracker-backend/internal/repositories"
	"github.com/stretchr/testify/assert"
	"gorm.io/driver/postgres"
	"gorm.io/gorm"
)
func newMockAnalyticsService(t *testing.T) (*AnalyticsService, sqlmock.Sqlmock) {
	db, mock, err := sqlmock.New()
	assert.NoError(t, err)
	dialector := postgres.New(postgres.Config{
		Conn:       db,
		DriverName: "postgres",
	})
	gormDB, err := gorm.Open(dialector, &gorm.Config{})
	assert.NoError(t, err)
	ucRepo := repositories.NewUserContentRepository(gormDB)
	svc := NewAnalyticsService(ucRepo)
	return svc, mock
}
func TestComputeStatistics_WithWatchedItems(t *testing.T) {
	svc, mock := newMockAnalyticsService(t)
	now := time.Date(2025, 3, 15, 10, 0, 0, 0, time.UTC)
	cols := []string{"id", "user_id", "content_type", "content_id", "status", "rating", "review", "created_at", "updated_at"}
	mock.ExpectQuery(regexp.QuoteMeta(
		`SELECT * FROM "user_contents" WHERE user_id = $1`,
	)).WithArgs(uint(1)).WillReturnRows(
		sqlmock.NewRows(cols).
			AddRow(1, 1, "movie", 100, "watched", 8, "", now, now).
			AddRow(2, 1, "movie", 101, "watched", 6, "", now, now).
			AddRow(3, 1, "series", 200, "planned", 0, "", now, now),
	)
	stats, err := svc.ComputeStatistics(1)
	assert.NoError(t, err)
	assert.NotNil(t, stats)
	assert.Equal(t, 3, stats.TotalItems)
	assert.Equal(t, 2, stats.TotalWatched)
	assert.Equal(t, 1, stats.TotalPlanned)
	assert.InDelta(t, 7.0, stats.AverageRating, 0.001)
	assert.Len(t, stats.RatingHistogram, 10)
	for _, b := range stats.RatingHistogram {
		switch b.Rating {
		case 6:
			assert.Equal(t, 1, b.Count)
		case 8:
			assert.Equal(t, 1, b.Count)
		default:
			assert.Equal(t, 0, b.Count)
		}
	}
	assert.Empty(t, stats.ByGenre)
	assert.NoError(t, mock.ExpectationsWereMet())
}
func TestComputeStatistics_EmptyLibrary(t *testing.T) {
	svc, mock := newMockAnalyticsService(t)
	mock.ExpectQuery(regexp.QuoteMeta(
		`SELECT * FROM "user_contents" WHERE user_id = $1`,
	)).WithArgs(uint(1)).WillReturnRows(sqlmock.NewRows(nil))
	stats, err := svc.ComputeStatistics(1)
	assert.NoError(t, err)
	assert.NotNil(t, stats)
	assert.Equal(t, 0, stats.TotalItems)
	assert.Equal(t, 0, stats.TotalWatched)
	assert.Equal(t, 0, stats.TotalPlanned)
	assert.InDelta(t, 0.0, stats.AverageRating, 0.001)
	assert.Empty(t, stats.ByGenre)
	assert.Empty(t, stats.ByMonth)
	assert.NoError(t, mock.ExpectationsWereMet())
}
