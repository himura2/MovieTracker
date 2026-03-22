package repositories
import (
	"github.com/example/movie-tracker-backend/internal/models"
	"gorm.io/gorm"
)
type UserContentRepository struct {
	db *gorm.DB
}
func NewUserContentRepository(db *gorm.DB) *UserContentRepository {
	return &UserContentRepository{db: db}
}
func (r *UserContentRepository) Create(item *models.UserContent) error {
	return r.db.Create(item).Error
}
func (r *UserContentRepository) Update(item *models.UserContent) error {
	return r.db.Save(item).Error
}
func (r *UserContentRepository) FindByID(id uint) (*models.UserContent, error) {
	var item models.UserContent
	if err := r.db.First(&item, id).Error; err != nil {
		return nil, err
	}
	return &item, nil
}
func (r *UserContentRepository) FindByUser(userID uint) ([]models.UserContent, error) {
	var items []models.UserContent
	if err := r.db.Where("user_id = ?", userID).Find(&items).Error; err != nil {
		return nil, err
	}
	return items, nil
}
func (r *UserContentRepository) Delete(id uint) error {
	return r.db.Delete(&models.UserContent{}, id).Error
}
func (r *UserContentRepository) FindByUserAndContent(userID uint, contentType models.UserContentType, contentID uint) (*models.UserContent, error) {
	var item models.UserContent
	if err := r.db.Where("user_id = ? AND content_type = ? AND content_id = ?", userID, contentType, contentID).First(&item).Error; err != nil {
		return nil, err
	}
	return &item, nil
}
func (r *UserContentRepository) FindWatchedByUser(userID uint) ([]models.UserContent, error) {
	var items []models.UserContent
	if err := r.db.Where("user_id = ? AND status = ?", userID, models.StatusWatched).Find(&items).Error; err != nil {
		return nil, err
	}
	return items, nil
}
