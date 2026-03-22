package services

import (
	"fmt"
	"sort"

	"github.com/example/movie-tracker-backend/internal/models"
	"github.com/example/movie-tracker-backend/internal/repositories"
)
type AnalyticsService struct {
	userContentRepo *repositories.UserContentRepository
	contentService  *ContentService
}
func NewAnalyticsService(
	userContentRepo *repositories.UserContentRepository,
) *AnalyticsService {
	return &AnalyticsService{
		userContentRepo: userContentRepo,
	}
}
func (s *AnalyticsService) SetContentService(cs *ContentService) {
	s.contentService = cs
}
type GenreCount struct {
	Genre string `json:"genre"`
	Count int    `json:"count"`
}
type RatingByMonth struct {
	Month        string  `json:"month"` 
	AverageScore float64 `json:"average_score"`
}
type RatingBucket struct {
	Rating int `json:"rating"`
	Count  int `json:"count"`
}
type MonthActivity struct {
	Month string `json:"month"`
	Count int    `json:"count"`
}
type FavoritePersonDTO struct {
	ID          int    `json:"id"`
	Name        string `json:"name"`
	ProfilePath string `json:"profile_path"`
	Count       int    `json:"count"`
}
type UserStatistics struct {
	TotalWatched  int     `json:"total_watched"`
	TotalPlanned  int     `json:"total_planned"`
	TotalItems    int     `json:"total_items"`
	AverageRating float64 `json:"average_rating"`
	ByGenre          []GenreCount     `json:"by_genre"`
	ByMonth          []RatingByMonth  `json:"by_month"`
	RatingHistogram  []RatingBucket   `json:"rating_histogram"`
	MonthlyTimeline  []MonthActivity  `json:"monthly_timeline"`
	TopActors    []FavoritePersonDTO `json:"top_actors"`
	TopDirectors []FavoritePersonDTO `json:"top_directors"`
}
func (s *AnalyticsService) ComputeStatistics(userID uint) (*UserStatistics, error) {
	allItems, err := s.userContentRepo.FindByUser(userID)
	if err != nil {
		return nil, err
	}
	totalItems := len(allItems)
	totalWatched := 0
	totalPlanned := 0
	ratingSum := 0
	ratingCount := 0
	genreCounts := map[string]int{}
	monthRatings := map[string][]int{}
	ratingHist := map[int]int{}
	monthCounts := map[string]int{}
	type personAgg struct {
		ID          int
		Name        string
		ProfilePath string
		Count       int
	}
	actorMap := map[int]*personAgg{}
	directorMap := map[int]*personAgg{}
	for _, item := range allItems {
		switch item.Status {
		case models.StatusWatched:
			totalWatched++
		case models.StatusPlanned:
			totalPlanned++
		}
		if item.Status != models.StatusWatched {
			continue
		}
		if item.Rating > 0 {
			ratingSum += item.Rating
			ratingCount++
			ratingHist[item.Rating]++
		}
		monthKey := item.CreatedAt.Format("2006-01")
		monthCounts[monthKey]++
		if s.contentService != nil {
			genres := s.fetchGenres(item)
			for _, g := range genres {
				if g != "" {
					genreCounts[g]++
				}
			}
		}
		if item.Rating > 0 {
			monthRatings[monthKey] = append(monthRatings[monthKey], item.Rating)
		}
		if item.Status == models.StatusWatched && s.contentService != nil {
			ct := string(item.ContentType)
			credits, _ := s.contentService.FetchCredits(ct, item.ContentID)
			for _, p := range credits {
				if p.Role == "actor" {
					if a, ok := actorMap[p.ID]; ok {
						a.Count++
					} else {
						actorMap[p.ID] = &personAgg{ID: p.ID, Name: p.Name, ProfilePath: p.ProfilePath, Count: 1}
					}
				} else if p.Role == "director" {
					if d, ok := directorMap[p.ID]; ok {
						d.Count++
					} else {
						directorMap[p.ID] = &personAgg{ID: p.ID, Name: p.Name, ProfilePath: p.ProfilePath, Count: 1}
					}
				}
			}
		}
	}
	avgRating := 0.0
	if ratingCount > 0 {
		avgRating = float64(ratingSum) / float64(ratingCount)
	}
	var byGenre []GenreCount
	for g, c := range genreCounts {
		byGenre = append(byGenre, GenreCount{Genre: g, Count: c})
	}
	sort.Slice(byGenre, func(i, j int) bool {
		return byGenre[i].Count > byGenre[j].Count
	})
	var byMonth []RatingByMonth
	for m, ratings := range monthRatings {
		sum := 0
		for _, r := range ratings {
			sum += r
		}
		avg := float64(sum) / float64(len(ratings))
		byMonth = append(byMonth, RatingByMonth{Month: m, AverageScore: avg})
	}
	sort.Slice(byMonth, func(i, j int) bool {
		return byMonth[i].Month < byMonth[j].Month
	})
	var histogram []RatingBucket
	for r := 1; r <= 10; r++ {
		histogram = append(histogram, RatingBucket{Rating: r, Count: ratingHist[r]})
	}
	var timeline []MonthActivity
	for m, c := range monthCounts {
		timeline = append(timeline, MonthActivity{Month: m, Count: c})
	}
	sort.Slice(timeline, func(i, j int) bool {
		return timeline[i].Month < timeline[j].Month
	})
	var topActors []FavoritePersonDTO
	for _, a := range actorMap {
		topActors = append(topActors, FavoritePersonDTO{ID: a.ID, Name: a.Name, ProfilePath: a.ProfilePath, Count: a.Count})
	}
	sort.Slice(topActors, func(i, j int) bool { return topActors[i].Count > topActors[j].Count })
	if len(topActors) > 5 {
		topActors = topActors[:5]
	}
	var topDirectors []FavoritePersonDTO
	for _, d := range directorMap {
		topDirectors = append(topDirectors, FavoritePersonDTO{ID: d.ID, Name: d.Name, ProfilePath: d.ProfilePath, Count: d.Count})
	}
	sort.Slice(topDirectors, func(i, j int) bool { return topDirectors[i].Count > topDirectors[j].Count })
	if len(topDirectors) > 5 {
		topDirectors = topDirectors[:5]
	}
	return &UserStatistics{
		TotalWatched:    totalWatched,
		TotalPlanned:    totalPlanned,
		TotalItems:      totalItems,
		AverageRating:   avgRating,
		ByGenre:         byGenre,
		ByMonth:         byMonth,
		RatingHistogram: histogram,
		MonthlyTimeline: timeline,
		TopActors:       topActors,
		TopDirectors:    topDirectors,
	}, nil
}
func (s *AnalyticsService) fetchGenres(item models.UserContent) []string {
	if s.contentService == nil {
		return nil
	}
	if item.ContentType == models.ContentTypeMovie {
		detail, err := s.contentService.GetMovieDetails(item.ContentID)
		if err == nil && detail != nil {
			return detail.Genres
		}
	} else if item.ContentType == models.ContentTypeSeries {
		detail, err := s.contentService.GetSeriesDetails(item.ContentID)
		if err == nil && detail != nil {
			return detail.Genres
		}
	}
	return []string{fmt.Sprintf("ID:%d", item.ContentID)}
}
