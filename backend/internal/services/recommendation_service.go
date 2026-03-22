package services

import (
	"encoding/json"
	"fmt"
	"net/http"
	"sort"

	"github.com/example/movie-tracker-backend/internal/models"
	"github.com/example/movie-tracker-backend/internal/repositories"
)
type RecommendationService struct {
	userContentRepo *repositories.UserContentRepository
	contentService  *ContentService
}
func NewRecommendationService(
	userContentRepo *repositories.UserContentRepository,
) *RecommendationService {
	return &RecommendationService{
		userContentRepo: userContentRepo,
	}
}
func (s *RecommendationService) SetContentService(cs *ContentService) {
	s.contentService = cs
}
type RecItem struct {
	ID         int     `json:"id"`
	Title      string  `json:"title"`
	PosterPath string  `json:"poster_path"`
	Year       int     `json:"year"`
	Rating     float64 `json:"rating"`
	MediaType  string  `json:"media_type"`
}
type RecSection struct {
	Title string    `json:"title"`
	Items []RecItem `json:"items"`
}
type RecommendResponse struct {
	Sections []RecSection `json:"sections"`
}
func (s *RecommendationService) Recommend(userID uint) (*RecommendResponse, error) {
	allItems, err := s.userContentRepo.FindByUser(userID)
	if err != nil {
		return nil, err
	}
	librarySet := map[string]bool{}
	for _, item := range allItems {
		key := fmt.Sprintf("%s:%d", item.ContentType, item.ContentID)
		librarySet[key] = true
	}
	watched, err := s.userContentRepo.FindWatchedByUser(userID)
	if err != nil {
		return nil, err
	}
	sort.Slice(watched, func(i, j int) bool {
		return watched[i].UpdatedAt.After(watched[j].UpdatedAt)
	})
	var sections []RecSection
	if len(watched) > 0 && s.contentService != nil {
		sec := s.buildLastWatchedSection(watched[0], librarySet)
		if len(sec.Items) > 0 {
			sections = append(sections, sec)
		}
	}
	if len(watched) > 0 && s.contentService != nil {
		sec := s.buildTopGenreSection(watched, librarySet)
		if len(sec.Items) > 0 {
			sections = append(sections, sec)
		}
	}
	if len(watched) > 0 && s.contentService != nil {
		sec := s.buildTopActorSection(watched, librarySet)
		if len(sec.Items) > 0 {
			sections = append(sections, sec)
		}
	}
	if len(watched) > 0 && s.contentService != nil {
		sec := s.buildTopDirectorSection(watched, librarySet)
		if len(sec.Items) > 0 {
			sections = append(sections, sec)
		}
	}
	if len(sections) < 2 && s.contentService != nil {
		sec := s.buildPopularSection(librarySet)
		if len(sec.Items) > 0 {
			sections = append(sections, sec)
		}
	}
	return &RecommendResponse{Sections: sections}, nil
}
func (s *RecommendationService) buildLastWatchedSection(item models.UserContent, lib map[string]bool) RecSection {
	mt := "movie"
	if item.ContentType == models.ContentTypeSeries {
		mt = "tv"
	}
	title := ""
	if mt == "movie" {
		d, err := s.contentService.GetMovieDetails(item.ContentID)
		if err == nil && d != nil {
			title = d.Title
		}
	} else {
		d, err := s.contentService.GetSeriesDetails(item.ContentID)
		if err == nil && d != nil {
			title = d.Title
		}
	}
	if title == "" {
		title = fmt.Sprintf("ID %d", item.ContentID)
	}
	url := fmt.Sprintf("https://api.themoviedb.org/3/%s/%d/recommendations?api_key=%s&language=ru-RU&page=1",
		mt, item.ContentID, s.contentService.tmdbAPIKey)
	items := s.fetchTMDBList(url, lib)
	return RecSection{
		Title: fmt.Sprintf("Потому что вы недавно посмотрели «%s»", title),
		Items: items,
	}
}
func (s *RecommendationService) buildTopGenreSection(watched []models.UserContent, lib map[string]bool) RecSection {
	genreCounts := map[string]int{}
	genreIDs := map[string]int{} 
	for _, item := range watched {
		mt := "movie"
		if item.ContentType == models.ContentTypeSeries {
			mt = "tv"
		}
		detail := s.fetchTMDBDetail(mt, item.ContentID)
		if detail == nil {
			continue
		}
		for _, g := range detail.Genres {
			genreCounts[g.Name]++
			genreIDs[g.Name] = g.ID
		}
	}
	if len(genreCounts) == 0 {
		return RecSection{}
	}
	topGenre := ""
	topCount := 0
	for g, c := range genreCounts {
		if c > topCount {
			topCount = c
			topGenre = g
		}
	}
	gID := genreIDs[topGenre]
	url := fmt.Sprintf("https://api.themoviedb.org/3/discover/movie?api_key=%s&language=ru-RU&sort_by=popularity.desc&with_genres=%d&page=1",
		s.contentService.tmdbAPIKey, gID)
	items := s.fetchTMDBList(url, lib)
	return RecSection{
		Title: fmt.Sprintf("В вашем любимом жанре: %s", topGenre),
		Items: items,
	}
}
func (s *RecommendationService) buildTopActorSection(watched []models.UserContent, lib map[string]bool) RecSection {
	type personInfo struct {
		ID   int
		Name string
	}
	actorCounts := map[int]*struct {
		Info  personInfo
		Count int
	}{}
	for _, item := range watched {
		ct := string(item.ContentType)
		credits, _ := s.contentService.FetchCredits(ct, item.ContentID)
		for _, p := range credits {
			if p.Role == "actor" {
				if a, ok := actorCounts[p.ID]; ok {
					a.Count++
				} else {
					actorCounts[p.ID] = &struct {
						Info  personInfo
						Count int
					}{Info: personInfo{ID: p.ID, Name: p.Name}, Count: 1}
				}
			}
		}
	}
	if len(actorCounts) == 0 {
		return RecSection{}
	}
	var topActor personInfo
	topCount := 0
	for _, a := range actorCounts {
		if a.Count > topCount {
			topCount = a.Count
			topActor = a.Info
		}
	}
	url := fmt.Sprintf("https://api.themoviedb.org/3/person/%d/movie_credits?api_key=%s&language=ru-RU",
		topActor.ID, s.contentService.tmdbAPIKey)
	items := s.fetchPersonCredits(url, lib)
	return RecSection{
		Title: fmt.Sprintf("С вашим любимым актёром: %s", topActor.Name),
		Items: items,
	}
}
func (s *RecommendationService) buildTopDirectorSection(watched []models.UserContent, lib map[string]bool) RecSection {
	type personInfo struct {
		ID   int
		Name string
	}
	dirCounts := map[int]*struct {
		Info  personInfo
		Count int
	}{}
	for _, item := range watched {
		ct := string(item.ContentType)
		credits, _ := s.contentService.FetchCredits(ct, item.ContentID)
		for _, p := range credits {
			if p.Role == "director" {
				if d, ok := dirCounts[p.ID]; ok {
					d.Count++
				} else {
					dirCounts[p.ID] = &struct {
						Info  personInfo
						Count int
					}{Info: personInfo{ID: p.ID, Name: p.Name}, Count: 1}
				}
			}
		}
	}
	if len(dirCounts) == 0 {
		return RecSection{}
	}
	var topDir personInfo
	topCount := 0
	for _, d := range dirCounts {
		if d.Count > topCount {
			topCount = d.Count
			topDir = d.Info
		}
	}
	url := fmt.Sprintf("https://api.themoviedb.org/3/person/%d/movie_credits?api_key=%s&language=ru-RU",
		topDir.ID, s.contentService.tmdbAPIKey)
	items := s.fetchPersonDirectorCredits(url, lib)
	return RecSection{
		Title: fmt.Sprintf("От вашего любимого режиссёра: %s", topDir.Name),
		Items: items,
	}
}
func (s *RecommendationService) buildPopularSection(lib map[string]bool) RecSection {
	url := fmt.Sprintf("https://api.themoviedb.org/3/movie/popular?api_key=%s&language=ru-RU&page=1",
		s.contentService.tmdbAPIKey)
	items := s.fetchTMDBList(url, lib)
	return RecSection{
		Title: "Популярное сейчас",
		Items: items,
	}
}
type tmdbGenre struct {
	ID   int    `json:"id"`
	Name string `json:"name"`
}
type tmdbDetailMin struct {
	Genres []tmdbGenre `json:"genres"`
}
func (s *RecommendationService) fetchTMDBDetail(mediaType string, id uint) *tmdbDetailMin {
	url := fmt.Sprintf("https://api.themoviedb.org/3/%s/%d?api_key=%s&language=ru-RU",
		mediaType, id, s.contentService.tmdbAPIKey)
	resp, err := http.Get(url)
	if err != nil || resp.StatusCode != 200 {
		return nil
	}
	defer resp.Body.Close()
	var data tmdbDetailMin
	if err := json.NewDecoder(resp.Body).Decode(&data); err != nil {
		return nil
	}
	return &data
}
func (s *RecommendationService) fetchTMDBList(url string, lib map[string]bool) []RecItem {
	resp, err := http.Get(url)
	if err != nil {
		return nil
	}
	defer resp.Body.Close()
	if resp.StatusCode != 200 {
		return nil
	}
	var data struct {
		Results []struct {
			ID          int     `json:"id"`
			Title       string  `json:"title"`
			Name        string  `json:"name"`
			PosterPath  string  `json:"poster_path"`
			ReleaseDate string  `json:"release_date"`
			FirstAir    string  `json:"first_air_date"`
			VoteAverage float64 `json:"vote_average"`
			MediaType   string  `json:"media_type"`
		} `json:"results"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&data); err != nil {
		return nil
	}
	var items []RecItem
	for _, r := range data.Results {
		mt := r.MediaType
		if mt == "" {
			mt = "movie"
		}
		ct := "movie"
		if mt == "tv" {
			ct = "series"
		}
		key := fmt.Sprintf("%s:%d", ct, r.ID)
		if lib[key] {
			continue
		}
		title := r.Title
		if title == "" {
			title = r.Name
		}
		year := 0
		date := r.ReleaseDate
		if date == "" {
			date = r.FirstAir
		}
		if len(date) >= 4 {
			fmt.Sscanf(date[:4], "%d", &year)
		}
		items = append(items, RecItem{
			ID:         r.ID,
			Title:      title,
			PosterPath: r.PosterPath,
			Year:       year,
			Rating:     r.VoteAverage,
			MediaType:  mt,
		})
		if len(items) >= 15 {
			break
		}
	}
	return items
}
func (s *RecommendationService) fetchPersonCredits(url string, lib map[string]bool) []RecItem {
	resp, err := http.Get(url)
	if err != nil {
		return nil
	}
	defer resp.Body.Close()
	if resp.StatusCode != 200 {
		return nil
	}
	var data struct {
		Cast []struct {
			ID          int     `json:"id"`
			Title       string  `json:"title"`
			PosterPath  string  `json:"poster_path"`
			ReleaseDate string  `json:"release_date"`
			VoteAverage float64 `json:"vote_average"`
			Popularity  float64 `json:"popularity"`
		} `json:"cast"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&data); err != nil {
		return nil
	}
	sort.Slice(data.Cast, func(i, j int) bool {
		return data.Cast[i].Popularity > data.Cast[j].Popularity
	})
	var items []RecItem
	for _, c := range data.Cast {
		key := fmt.Sprintf("movie:%d", c.ID)
		if lib[key] {
			continue
		}
		year := 0
		if len(c.ReleaseDate) >= 4 {
			fmt.Sscanf(c.ReleaseDate[:4], "%d", &year)
		}
		if c.PosterPath == "" {
			continue
		}
		items = append(items, RecItem{
			ID:         c.ID,
			Title:      c.Title,
			PosterPath: c.PosterPath,
			Year:       year,
			Rating:     c.VoteAverage,
			MediaType:  "movie",
		})
		if len(items) >= 15 {
			break
		}
	}
	return items
}
func (s *RecommendationService) fetchPersonDirectorCredits(url string, lib map[string]bool) []RecItem {
	resp, err := http.Get(url)
	if err != nil {
		return nil
	}
	defer resp.Body.Close()
	if resp.StatusCode != 200 {
		return nil
	}
	var data struct {
		Crew []struct {
			ID          int     `json:"id"`
			Title       string  `json:"title"`
			PosterPath  string  `json:"poster_path"`
			ReleaseDate string  `json:"release_date"`
			VoteAverage float64 `json:"vote_average"`
			Popularity  float64 `json:"popularity"`
			Job         string  `json:"job"`
		} `json:"crew"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&data); err != nil {
		return nil
	}
	type dirMovie struct {
		ID          int
		Title       string
		PosterPath  string
		ReleaseDate string
		VoteAverage float64
		Popularity  float64
	}
	var directors []dirMovie
	for _, c := range data.Crew {
		if c.Job == "Director" {
			directors = append(directors, dirMovie{
				ID: c.ID, Title: c.Title, PosterPath: c.PosterPath,
				ReleaseDate: c.ReleaseDate, VoteAverage: c.VoteAverage, Popularity: c.Popularity,
			})
		}
	}
	sort.Slice(directors, func(i, j int) bool {
		return directors[i].Popularity > directors[j].Popularity
	})
	var items []RecItem
	for _, c := range directors {
		key := fmt.Sprintf("movie:%d", c.ID)
		if lib[key] {
			continue
		}
		year := 0
		if len(c.ReleaseDate) >= 4 {
			fmt.Sscanf(c.ReleaseDate[:4], "%d", &year)
		}
		if c.PosterPath == "" {
			continue
		}
		items = append(items, RecItem{
			ID:         c.ID,
			Title:      c.Title,
			PosterPath: c.PosterPath,
			Year:       year,
			Rating:     c.VoteAverage,
			MediaType:  "movie",
		})
		if len(items) >= 15 {
			break
		}
	}
	return items
}
