package controllers
import (
	"fmt"
	"net/http"
	"github.com/gin-gonic/gin"
	"github.com/go-playground/validator/v10"
	"github.com/example/movie-tracker-backend/internal/services"
)
type AuthController struct {
	authService *services.AuthService
}
func NewAuthController(authService *services.AuthService) *AuthController {
	return &AuthController{authService: authService}
}
func formatValidationError(err error) string {
	if errs, ok := err.(validator.ValidationErrors); ok && len(errs) > 0 {
		e := errs[0]
		switch e.Field() {
		case "Email":
			switch e.Tag() {
			case "required":
				return "Email обязателен"
			case "email":
				return "Email должен быть валидным"
			}
		case "Password":
			switch e.Tag() {
			case "required":
				return "Пароль обязателен"
			case "min":
				return fmt.Sprintf("Пароль должен быть не менее %s символов", e.Param())
			}
		}
	}
	return err.Error()
}
type registerRequest struct {
	Email    string `json:"email" binding:"required,email"`
	Password string `json:"password" binding:"required,min=6"`
}
func (c *AuthController) Register(ctx *gin.Context) {
	var req registerRequest
	if err := ctx.ShouldBindJSON(&req); err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"error": formatValidationError(err)})
		return
	}
	user, err := c.authService.Register(req.Email, req.Password)
	if err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	ctx.JSON(http.StatusCreated, gin.H{
		"id":    user.ID,
		"email": user.Email,
	})
}
type loginRequest struct {
	Email    string `json:"email" binding:"required,email"`
	Password string `json:"password" binding:"required"`
}
func (c *AuthController) Login(ctx *gin.Context) {
	var req loginRequest
	if err := ctx.ShouldBindJSON(&req); err != nil {
		ctx.JSON(http.StatusBadRequest, gin.H{"error": formatValidationError(err)})
		return
	}
	token, err := c.authService.Login(req.Email, req.Password)
	if err != nil {
		ctx.JSON(http.StatusUnauthorized, gin.H{"error": "Неверный email или пароль"})
		return
	}
	ctx.JSON(http.StatusOK, gin.H{"token": token})
}
