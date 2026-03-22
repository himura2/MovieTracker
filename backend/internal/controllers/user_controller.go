package controllers

import (
	"net/http"
	"strconv"

	"github.com/example/movie-tracker-backend/internal/models"
	"github.com/example/movie-tracker-backend/internal/services"
	"github.com/gin-gonic/gin"
)
type UserController struct {
	contentService        *services.ContentService
	analyticsService      *services.AnalyticsService
	recommendationService *services.RecommendationService
}
func NewUserController(
	contentService *services.ContentService,
	analyticsService *services.AnalyticsService,
	recommendationService *services.RecommendationService,
) *UserController {
	return &UserController{
		contentService:        contentService,
		analyticsService:      analyticsService,
		recommendationService: recommendationService,
	}
}
type addUserContentRequest struct {
	ContentType string `json:"content_type" binding:"required"`
	ContentID   uint   `json:"content_id" binding:"required"`
	Status      string `json:"status" binding:"required"`
	Rating      int    `json:"rating"`
	Review      string `json:"review"`
}
func (c *UserController) AddUserContent(ctx *gin.Context) {
	userID := ctx.GetUint("user_id")
	var req addUserContentRequest
	if err := ctx.ShouldBindJSON(&req); err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	status := models.UserContentStatus(req.Status)
	contentType := models.UserContentType(req.ContentType)
	item, err := c.contentService.AddUserContent(
		userID,
		contentType,
		req.ContentID,
		status,
		req.Rating,
		req.Review,
	)
	if err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	ctx.JSON(http.StatusCreated, item)
}
func (c *UserController) ListUserContent(ctx *gin.Context) {
	userID := ctx.GetUint("user_id")
	items, err := c.contentService.ListUserContentEnriched(userID)
	if err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	ctx.JSON(http.StatusOK, items)
}
type updateUserContentRequest struct {
	Status string `json:"status" binding:"required"`
	Rating int    `json:"rating"`
	Review string `json:"review"`
}
func (c *UserController) UpdateUserContent(ctx *gin.Context) {
	userID := ctx.GetUint("user_id")
	idStr := ctx.Param("id")
	idUint64, err := strconv.ParseUint(idStr, 10, 64)
	if err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"error": "invalid id"})
		return
	}
	var req updateUserContentRequest
	if err := ctx.ShouldBindJSON(&req); err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	status := models.UserContentStatus(req.Status)
	item, err := c.contentService.UpdateUserContent(userID, uint(idUint64), status, req.Rating, req.Review)
	if err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	ctx.JSON(http.StatusOK, item)
}
func (c *UserController) DeleteUserContent(ctx *gin.Context) {
	userID := ctx.GetUint("user_id")
	idStr := ctx.Param("id")
	idUint64, err := strconv.ParseUint(idStr, 10, 64)
	if err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"error": "invalid id"})
		return
	}
	if err := c.contentService.DeleteUserContent(userID, uint(idUint64)); err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	ctx.JSON(http.StatusOK, gin.H{"message": "deleted"})
}
func (c *UserController) GetStatistics(ctx *gin.Context) {
	userID := ctx.GetUint("user_id")
	stats, err := c.analyticsService.ComputeStatistics(userID)
	if err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	ctx.JSON(http.StatusOK, stats)
}
func (c *UserController) GetRecommendations(ctx *gin.Context) {
	userID := ctx.GetUint("user_id")
	resp, err := c.recommendationService.Recommend(userID)
	if err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	ctx.JSON(http.StatusOK, resp)
}
