package controllers
import (
	"net/http"
	"strconv"
	"github.com/gin-gonic/gin"
	"github.com/example/movie-tracker-backend/internal/services"
)
type ContentController struct {
	contentService *services.ContentService
}
func NewContentController(contentService *services.ContentService) *ContentController {
	return &ContentController{contentService: contentService}
}
func (c *ContentController) SearchMovies(ctx *gin.Context) {
	query := ctx.Query("q")
	if query == "" {
		ctx.JSON(http.StatusBadRequest, gin.H{"error": "missing search query"})
		return
	}
	pageStr := ctx.DefaultQuery("page", "1")
	page, err := strconv.Atoi(pageStr)
	if err != nil || page < 1 {
		page = 1
	}
	typeFilter := ctx.DefaultQuery("type", "all")
	yearStr := ctx.Query("year")
	year := 0
	if yearStr != "" {
		y, err := strconv.Atoi(yearStr)
		if err == nil {
			year = y
		}
	}
	results, err := c.contentService.SearchMovies(query, page, typeFilter, year)
	if err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	ctx.JSON(http.StatusOK, results)
}
func (c *ContentController) GetMovieByID(ctx *gin.Context) {
	idStr := ctx.Param("id")
	idUint64, err := strconv.ParseUint(idStr, 10, 64)
	if err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"error": "invalid movie id"})
		return
	}
	movie, err := c.contentService.GetMovieDetails(uint(idUint64))
	if err != nil {
		ctx.JSON(http.StatusNotFound, gin.H{"error": "movie not found"})
		return
	}
	ctx.JSON(http.StatusOK, movie)
}
func (c *ContentController) SearchSeries(ctx *gin.Context) {
	query := ctx.Query("q")
	if query == "" {
		ctx.JSON(http.StatusBadRequest, gin.H{"error": "missing search query"})
		return
	}
	pageStr := ctx.DefaultQuery("page", "1")
	page, err := strconv.Atoi(pageStr)
	if err != nil || page < 1 {
		page = 1
	}
	yearStr := ctx.Query("year")
	year := 0
	if yearStr != "" {
		y, err := strconv.Atoi(yearStr)
		if err == nil {
			year = y
		}
	}
	results, err := c.contentService.SearchSeries(query, page, year)
	if err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	ctx.JSON(http.StatusOK, results)
}
func (c *ContentController) GetSeriesByID(ctx *gin.Context) {
	idStr := ctx.Param("id")
	idUint64, err := strconv.ParseUint(idStr, 10, 64)
	if err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"error": "invalid series id"})
		return
	}
	series, err := c.contentService.GetSeriesDetails(uint(idUint64))
	if err != nil {
		ctx.JSON(http.StatusNotFound, gin.H{"error": "series not found"})
		return
	}
	ctx.JSON(http.StatusOK, series)
}
func (c *ContentController) GetPersonByID(ctx *gin.Context) {
	idStr := ctx.Param("id")
	idUint64, err := strconv.ParseUint(idStr, 10, 64)
	if err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"error": "invalid person id"})
		return
	}
	person, err := c.contentService.GetPersonDetails(uint(idUint64))
	if err != nil {
		ctx.JSON(http.StatusNotFound, gin.H{"error": "person not found"})
		return
	}
	ctx.JSON(http.StatusOK, person)
}
func (c *ContentController) SearchPeople(ctx *gin.Context) {
	query := ctx.Query("q")
	if query == "" {
		ctx.JSON(http.StatusBadRequest, gin.H{"error": "missing search query"})
		return
	}
	pageStr := ctx.DefaultQuery("page", "1")
	page, err := strconv.Atoi(pageStr)
	if err != nil || page < 1 {
		page = 1
	}
	results, err := c.contentService.SearchPeople(query, page)
	if err != nil {
		ctx.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	ctx.JSON(http.StatusOK, results)
}
