package main
import (
	"log"
	"os"
	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
	"github.com/example/movie-tracker-backend/internal/config"
	"github.com/example/movie-tracker-backend/internal/controllers"
	"github.com/example/movie-tracker-backend/internal/middleware"
	"github.com/example/movie-tracker-backend/internal/repositories"
	"github.com/example/movie-tracker-backend/internal/services"
)
func main() {
	cfg := config.Load()
	db, err := config.InitDB(cfg)
	if err != nil {
		log.Fatalf("failed to connect to database: %v", err)
	}
	if err := config.AutoMigrate(db); err != nil {
		log.Fatalf("failed to run database migrations: %v", err)
	}
	userRepo := repositories.NewUserRepository(db)
	userContentRepo := repositories.NewUserContentRepository(db)
	authService := services.NewAuthService(userRepo, cfg.JWTSecret)
	contentService := services.NewContentService(userContentRepo, cfg.TMDBAPIKey)
	analyticsService := services.NewAnalyticsService(userContentRepo)
	analyticsService.SetContentService(contentService)
	recommendationService := services.NewRecommendationService(userContentRepo)
	recommendationService.SetContentService(contentService)
	authController := controllers.NewAuthController(authService)
	contentController := controllers.NewContentController(contentService)
	userController := controllers.NewUserController(contentService, analyticsService, recommendationService)
	router := gin.Default()
	router.Use(cors.New(cors.Config{
		AllowOrigins:     []string{"http://localhost:5173"},
		AllowMethods:     []string{"GET", "POST", "PUT", "DELETE", "OPTIONS"},
		AllowHeaders:     []string{"Origin", "Content-Type", "Authorization"},
		AllowCredentials: true,
	}))
	log.Printf("starting server on port %s", cfg.Port)
	api := router.Group("/api")
	{
		api.POST("/register", authController.Register)
		api.POST("/login", authController.Login)
		api.GET("/movies/search", contentController.SearchMovies)
		api.GET("/movies/:id", contentController.GetMovieByID)
		api.GET("/series/search", contentController.SearchSeries)
		api.GET("/series/:id", contentController.GetSeriesByID)
		api.GET("/people/search", contentController.SearchPeople)
		api.GET("/people/:id", contentController.GetPersonByID)
	}
	authMiddleware := middleware.JWTAuthMiddleware(cfg.JWTSecret)
	protected := api.Group("/user")
	protected.Use(authMiddleware)
	{
		protected.POST("/content", userController.AddUserContent)
		protected.GET("/content", userController.ListUserContent)
		protected.PUT("/content/:id", userController.UpdateUserContent)
		protected.DELETE("/content/:id", userController.DeleteUserContent)
		protected.GET("/statistics", userController.GetStatistics)
		protected.GET("/recommendations", userController.GetRecommendations)
	}
	if err := router.Run(":" + cfg.Port); err != nil {
		log.Println("server failed:", err)
		os.Exit(1)
	}
}
