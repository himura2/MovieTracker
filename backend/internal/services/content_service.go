package services

import (
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strconv"
	"strings"

	"github.com/example/movie-tracker-backend/internal/models"
	"github.com/example/movie-tracker-backend/internal/repositories"
)
type ContentService struct {
	userContentRepo *repositories.UserContentRepository
	tmdbAPIKey      string
	movieGenreMap map[int]string
	tvGenreMap    map[int]string
}
func NewContentService(
	userContentRepo *repositories.UserContentRepository,
	tmdbAPIKey string,
) *ContentService {
	return &ContentService{
		userContentRepo: userContentRepo,
		tmdbAPIKey:      tmdbAPIKey,
	}
}
type SimpleMovieDTO struct {
	ID          uint    `json:"id"`
	Title       string  `json:"title"`
	OriginalTitle string `json:"original_title,omitempty"`
	Year        int     `json:"year"`
	Description string  `json:"description"`
	Genre       string  `json:"genre"`
	Type        string  `json:"type,omitempty"`
	PosterPath  string  `json:"poster_path,omitempty"`
	Rating      float64 `json:"rating,omitempty"`
}
type SearchResult struct {
	Results      []SimpleMovieDTO `json:"results"`
	Page         int              `json:"page"`
	TotalPages   int              `json:"total_pages"`
	TotalResults int              `json:"total_results"`
}
type PersonKnownForDTO struct {
	ID         int    `json:"id"`
	MediaType  string `json:"media_type"`
	Title      string `json:"title,omitempty"`
	Name       string `json:"name,omitempty"`
	PosterPath string `json:"poster_path,omitempty"`
}
type PersonDTO struct {
	ID                 int                  `json:"id"`
	Name               string               `json:"name"`
	KnownForDepartment string               `json:"known_for_department"`
	ProfilePath        string               `json:"profile_path,omitempty"`
	Popularity         float64              `json:"popularity,omitempty"`
	KnownFor           []PersonKnownForDTO  `json:"known_for,omitempty"`
}
type PersonSearchResult struct {
	Results      []PersonDTO `json:"results"`
	Page         int         `json:"page"`
	TotalPages   int         `json:"total_pages"`
	TotalResults int         `json:"total_results"`
}
type MovieDetailDTO struct {
	ID            uint     `json:"id"`
	Title         string   `json:"title"`
	OriginalTitle string   `json:"original_title"`
	Type          string   `json:"type"`
	Year          int      `json:"year"`
	Description   string   `json:"description"`
	Genres        []string `json:"genres"`
	PosterPath    string   `json:"poster_path"`
	Rating        float64  `json:"rating"`
	VoteCount     int      `json:"vote_count"`
	Runtime       int      `json:"runtime"`
	Budget        int      `json:"budget"`
	Revenue       int      `json:"revenue"`
	Cast          []string `json:"cast"`
	Director      string   `json:"director"`
	Writers       []string `json:"writers"`
}
func (s *ContentService) getGenreMap(mediaType string) (map[int]string, error) {
	var target *map[int]string
	if mediaType == "tv" {
		target = &s.tvGenreMap
	} else {
		target = &s.movieGenreMap
	}
	if *target != nil {
		return *target, nil
	}
	url := fmt.Sprintf("https://api.themoviedb.org/3/genre/%s/list?api_key=%s&language=ru-RU", mediaType, s.tmdbAPIKey)
	resp, err := http.Get(url)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("failed to fetch genre list: %d", resp.StatusCode)
	}
	var data struct {
		Genres []struct {
			ID   int    `json:"id"`
			Name string `json:"name"`
		} `json:"genres"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&data); err != nil {
		return nil, err
	}
	m := map[int]string{}
	for _, g := range data.Genres {
		m[g.ID] = g.Name
	}
	*target = m
	return m, nil
}
func (s *ContentService) SearchMovies(query string, page int, mediaType string, year int) (SearchResult, error) {
	if s.tmdbAPIKey == "" {
		return SearchResult{
			Results: []SimpleMovieDTO{
				{ID: 1, Title: "Mock Movie 1", Year: 2020, Description: "Example movie for demo", Genre: "Drama", Type: "movie"},
				{ID: 2, Title: "Mock Movie 2", Year: 2021, Description: "Another example movie", Genre: "Action", Type: "movie"},
			},
			Page:         1,
			TotalPages:   1,
			TotalResults: 2,
		}, nil
	}
	if page <= 0 {
		page = 1
	}
	effectiveType := mediaType
	var endpoint string
	switch mediaType {
	case "movie":
		endpoint = "https://api.themoviedb.org/3/search/movie"
	case "tv":
		endpoint = "https://api.themoviedb.org/3/search/tv"
	default:
		endpoint = "https://api.themoviedb.org/3/search/multi"
	}
	url := fmt.Sprintf("%s?api_key=%s&language=ru-RU&query=%s&page=%d", endpoint, s.tmdbAPIKey, url.QueryEscape(query), page)
	if year > 0 {
		if mediaType == "movie" {
			url = fmt.Sprintf("%s&year=%d", url, year)
		} else if mediaType == "tv" {
			url = fmt.Sprintf("%s&first_air_date_year=%d", url, year)
		}
	}
	resp, err := http.Get(url)
	if err != nil {
		return SearchResult{}, err
	}
	defer resp.Body.Close()
	body, err := io.ReadAll(resp.Body)
	if err != nil {
		return SearchResult{}, err
	}
	var tmdbResp struct {
		Page         int `json:"page"`
		TotalPages   int `json:"total_pages"`
		TotalResults int `json:"total_results"`
		Results []struct {
			MediaType    string  `json:"media_type"`
			ID           int     `json:"id"`
			Title        string  `json:"title"`
			Name         string  `json:"name"`
			Overview     string  `json:"overview"`
			ReleaseDate  string  `json:"release_date"`
			FirstAirDate string  `json:"first_air_date"`
			GenreIDs     []int   `json:"genre_ids"`
			PosterPath   string  `json:"poster_path"`
			VoteAverage  float64 `json:"vote_average"`
		} `json:"results"`
	}
	if err := json.Unmarshal(body, &tmdbResp); err != nil {
		return SearchResult{}, err
	}
	var results []SimpleMovieDTO
	for _, r := range tmdbResp.Results {
		mt := r.MediaType
		if mt == "" {
			mt = effectiveType
		}
		if mt != "movie" && mt != "tv" {
			continue
		}
		year := 0
		date := r.ReleaseDate
		if mt == "tv" {
			date = r.FirstAirDate
		}
		if len(date) >= 4 {
			y, _ := strconv.Atoi(date[0:4])
			year = y
		}
		title := r.Title
		if title == "" {
			title = r.Name
		}
		genre := ""
		if len(r.GenreIDs) > 0 {
			if gmap, err := s.getGenreMap(mt); err == nil {
				var names []string
				for _, id := range r.GenreIDs {
					if n, ok := gmap[id]; ok {
						names = append(names, n)
					}
				}
				if len(names) > 0 {
					genre = strings.Join(names, ", ")
				}
			}
		}
		results = append(results, SimpleMovieDTO{
			ID:          uint(r.ID),
			Title:       title,
			Year:        year,
			Description: r.Overview,
			Genre:       genre,
			Type:        mt,
			PosterPath:  r.PosterPath,
			Rating:      r.VoteAverage,
		})
	}
	return SearchResult{
		Results:      results,
		Page:         tmdbResp.Page,
		TotalPages:   tmdbResp.TotalPages,
		TotalResults: tmdbResp.TotalResults,
	}, nil
}
func (s *ContentService) GetMovieDetails(id uint) (*MovieDetailDTO, error) {
	if s.tmdbAPIKey == "" {
		return nil, errors.New("TMDB API key not configured")
	}
	type tmdbDetailResp struct {
		ID            int     `json:"id"`
		Title         string  `json:"title"`
		Name          string  `json:"name"`
		OriginalTitle string  `json:"original_title"`
		OriginalName  string  `json:"original_name"`
		Overview      string  `json:"overview"`
		ReleaseDate   string  `json:"release_date"`
		FirstAirDate  string  `json:"first_air_date"`
		Genres        []struct {
			Name string `json:"name"`
		} `json:"genres"`
		PosterPath  string `json:"poster_path"`
		VoteAverage float64 `json:"vote_average"`
		VoteCount   int     `json:"vote_count"`
		Runtime     int     `json:"runtime"`
		Budget      int     `json:"budget"`
		Revenue     int     `json:"revenue"`
		Credits struct {
			Cast []struct {
				ID          int    `json:"id"`
				Name        string `json:"name"`
				ProfilePath string `json:"profile_path"`
			} `json:"cast"`
			Crew []struct {
				ID          int    `json:"id"`
				Job         string `json:"job"`
				Name        string `json:"name"`
				ProfilePath string `json:"profile_path"`
			} `json:"crew"`
		} `json:"credits"`
	}
	fetch := func(url string) (*tmdbDetailResp, int, error) {
		resp, err := http.Get(url)
		if err != nil {
			return nil, 0, err
		}
		defer resp.Body.Close()
		if resp.StatusCode != http.StatusOK {
			return nil, resp.StatusCode, nil
		}
		var data tmdbDetailResp
		if err := json.NewDecoder(resp.Body).Decode(&data); err != nil {
			return nil, 0, err
		}
		return &data, resp.StatusCode, nil
	}
	base := fmt.Sprintf("https://api.themoviedb.org/3/movie/%d?api_key=%s&language=ru-RU&append_to_response=credits", id, s.tmdbAPIKey)
	resp, status, err := fetch(base)
	if err != nil {
		return nil, err
	}
	mediaType := "movie"
	if status == http.StatusNotFound {
		base = fmt.Sprintf("https://api.themoviedb.org/3/tv/%d?api_key=%s&language=ru-RU&append_to_response=credits", id, s.tmdbAPIKey)
		resp, status, err = fetch(base)
		if err != nil {
			return nil, err
		}
		if status == http.StatusNotFound {
			return nil, errors.New("not found")
		}
		mediaType = "tv"
	}
	genres := make([]string, 0, len(resp.Genres))
	for _, g := range resp.Genres {
		genres = append(genres, g.Name)
	}
	castList := make([]string, 0, 5)
	for i, c := range resp.Credits.Cast {
		if i >= 5 {
			break
		}
		castList = append(castList, c.Name)
	}
	director := ""
	writers := make([]string, 0)
	for _, c := range resp.Credits.Crew {
		if c.Job == "Director" {
			director = c.Name
		}
		if c.Job == "Writer" || c.Job == "Screenplay" || c.Job == "Story" {
			writers = append(writers, c.Name)
		}
	}
	year := 0
	date := resp.ReleaseDate
	if mediaType == "tv" {
		date = resp.FirstAirDate
	}
	if len(date) >= 4 {
		y, _ := strconv.Atoi(date[0:4])
		year = y
	}
	title := resp.Title
	if title == "" {
		title = resp.Name
	}
	original := resp.OriginalTitle
	if original == "" {
		original = resp.OriginalName
	}
	return &MovieDetailDTO{
		ID:            uint(resp.ID),
		Title:         title,
		OriginalTitle: original,
		Type:          mediaType,
		Year:          year,
		Description:   resp.Overview,
		Genres:        genres,
		PosterPath:    resp.PosterPath,
		Rating:        resp.VoteAverage,
		VoteCount:     resp.VoteCount,
		Runtime:       resp.Runtime,
		Cast:          castList,
		Director:      director,
		Writers:       writers,
	}, nil
}
func (s *ContentService) SearchSeries(query string, page int, year int) (SearchResult, error) {
	if s.tmdbAPIKey == "" {
		return SearchResult{
			Results: []SimpleMovieDTO{
				{ID: 1, Title: "Mock Series 1", Year: 2020, Description: "Example series for demo", Genre: "Drama", Type: "tv"},
				{ID: 2, Title: "Mock Series 2", Year: 2021, Description: "Another example series", Genre: "Action", Type: "tv"},
			},
			Page:         1,
			TotalPages:   1,
			TotalResults: 2,
		}, nil
	}
	if page <= 0 {
		page = 1
	}
	endpoint := "https://api.themoviedb.org/3/search/tv"
	url := fmt.Sprintf("%s?api_key=%s&language=ru-RU&query=%s&page=%d", endpoint, s.tmdbAPIKey, url.QueryEscape(query), page)
	if year > 0 {
		url = fmt.Sprintf("%s&first_air_date_year=%d", url, year)
	}
	resp, err := http.Get(url)
	if err != nil {
		return SearchResult{}, err
	}
	defer resp.Body.Close()
	body, err := io.ReadAll(resp.Body)
	if err != nil {
		return SearchResult{}, err
	}
	var tmdbResp struct {
		Page         int `json:"page"`
		TotalPages   int `json:"total_pages"`
		TotalResults int `json:"total_results"`
		Results []struct {
			ID           int     `json:"id"`
			Name         string  `json:"name"`
			Overview     string  `json:"overview"`
			FirstAirDate string  `json:"first_air_date"`
			GenreIDs     []int   `json:"genre_ids"`
			PosterPath   string  `json:"poster_path"`
			VoteAverage  float64 `json:"vote_average"`
		} `json:"results"`
	}
	if err := json.Unmarshal(body, &tmdbResp); err != nil {
		return SearchResult{}, err
	}
	var results []SimpleMovieDTO
	for _, r := range tmdbResp.Results {
		year := 0
		if len(r.FirstAirDate) >= 4 {
			y, _ := strconv.Atoi(r.FirstAirDate[0:4])
			year = y
		}
		genre := ""
		if len(r.GenreIDs) > 0 {
			if gmap, err := s.getGenreMap("tv"); err == nil {
				var names []string
				for _, id := range r.GenreIDs {
					if n, ok := gmap[id]; ok {
						names = append(names, n)
					}
				}
				if len(names) > 0 {
					genre = strings.Join(names, ", ")
				}
			}
		}
		results = append(results, SimpleMovieDTO{
			ID:          uint(r.ID),
			Title:       r.Name,
			Year:        year,
			Description: r.Overview,
			Genre:       genre,
			Type:        "tv",
			PosterPath:  r.PosterPath,
			Rating:      r.VoteAverage,
		})
	}
	return SearchResult{
		Results:      results,
		Page:         tmdbResp.Page,
		TotalPages:   tmdbResp.TotalPages,
		TotalResults: tmdbResp.TotalResults,
	}, nil
}
func (s *ContentService) GetSeriesDetails(id uint) (*MovieDetailDTO, error) {
	if s.tmdbAPIKey == "" {
		return nil, errors.New("TMDB API key not configured")
	}
	type tmdbSeriesResp struct {
		ID           int     `json:"id"`
		Name         string  `json:"name"`
		Overview     string  `json:"overview"`
		FirstAirDate string  `json:"first_air_date"`
		Genres []struct {
			Name string `json:"name"`
		} `json:"genres"`
		PosterPath  string `json:"poster_path"`
		VoteAverage float64 `json:"vote_average"`
		VoteCount   int     `json:"vote_count"`
		NumberOfSeasons int `json:"number_of_seasons"`
		NumberOfEpisodes int `json:"number_of_episodes"`
		Credits struct {
			Cast []struct {
				ID          int    `json:"id"`
				Name        string `json:"name"`
				ProfilePath string `json:"profile_path"`
			} `json:"cast"`
			Crew []struct {
				ID          int    `json:"id"`
				Job         string `json:"job"`
				Name        string `json:"name"`
				ProfilePath string `json:"profile_path"`
			} `json:"crew"`
		} `json:"credits"`
	}
	url := fmt.Sprintf("https://api.themoviedb.org/3/tv/%d?api_key=%s&language=ru-RU&append_to_response=credits", id, s.tmdbAPIKey)
	resp, err := http.Get(url)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	if resp.StatusCode == http.StatusNotFound {
		return nil, errors.New("series not found")
	}
	var data tmdbSeriesResp
	if err := json.NewDecoder(resp.Body).Decode(&data); err != nil {
		return nil, err
	}
	genres := make([]string, 0, len(data.Genres))
	for _, g := range data.Genres {
		genres = append(genres, g.Name)
	}
	castList := make([]string, 0, 5)
	for i, c := range data.Credits.Cast {
		if i >= 5 {
			break
		}
		castList = append(castList, c.Name)
	}
	director := ""
	writers := make([]string, 0)
	for _, c := range data.Credits.Crew {
		if c.Job == "Director" {
			director = c.Name
		}
		if c.Job == "Writer" || c.Job == "Screenplay" || c.Job == "Story" {
			writers = append(writers, c.Name)
		}
	}
	year := 0
	if len(data.FirstAirDate) >= 4 {
		y, _ := strconv.Atoi(data.FirstAirDate[0:4])
		year = y
	}
	return &MovieDetailDTO{
		ID:          uint(data.ID),
		Title:       data.Name,
		OriginalTitle: data.Name,
		Type:        "tv",
		Year:        year,
		Description: data.Overview,
		Genres:      genres,
		PosterPath:  data.PosterPath,
		Rating:      data.VoteAverage,
		VoteCount:   data.VoteCount,
		Runtime:     data.NumberOfSeasons,
		Budget:      data.NumberOfEpisodes,
		Cast:        castList,
		Director:    director,
		Writers:     writers,
	}, nil
}
type CreditPerson struct {
	ID          int    `json:"id"`
	Name        string `json:"name"`
	ProfilePath string `json:"profile_path"`
	Role        string `json:"role"`
}
func (s *ContentService) FetchCredits(contentType string, contentID uint) ([]CreditPerson, error) {
	if s.tmdbAPIKey == "" {
		return nil, nil
	}
	mediaType := "movie"
	if contentType == "series" || contentType == "tv" {
		mediaType = "tv"
	}
	type creditsResp struct {
		Credits struct {
			Cast []struct {
				ID          int    `json:"id"`
				Name        string `json:"name"`
				ProfilePath string `json:"profile_path"`
			} `json:"cast"`
			Crew []struct {
				ID          int    `json:"id"`
				Job         string `json:"job"`
				Name        string `json:"name"`
				ProfilePath string `json:"profile_path"`
			} `json:"crew"`
		} `json:"credits"`
	}
	url := fmt.Sprintf("https://api.themoviedb.org/3/%s/%d?api_key=%s&language=ru-RU&append_to_response=credits", mediaType, contentID, s.tmdbAPIKey)
	resp, err := http.Get(url)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return nil, nil
	}
	var data creditsResp
	if err := json.NewDecoder(resp.Body).Decode(&data); err != nil {
		return nil, err
	}
	var persons []CreditPerson
	for _, c := range data.Credits.Cast {
		persons = append(persons, CreditPerson{
			ID:          c.ID,
			Name:        c.Name,
			ProfilePath: c.ProfilePath,
			Role:        "actor",
		})
	}
	for _, c := range data.Credits.Crew {
		if c.Job == "Director" {
			persons = append(persons, CreditPerson{
				ID:          c.ID,
				Name:        c.Name,
				ProfilePath: c.ProfilePath,
				Role:        "director",
			})
		}
	}
	return persons, nil
}
func (s *ContentService) SearchPeople(query string, page int) (PersonSearchResult, error) {
	if s.tmdbAPIKey == "" {
		return PersonSearchResult{
			Results: []PersonDTO{
				{ID: 1, Name: "Mock Person 1", KnownForDepartment: "Acting"},
				{ID: 2, Name: "Mock Person 2", KnownForDepartment: "Directing"},
			},
			Page:         1,
			TotalPages:   1,
			TotalResults: 2,
		}, nil
	}
	if page <= 0 {
		page = 1
	}
	endpoint := "https://api.themoviedb.org/3/search/person"
	url := fmt.Sprintf("%s?api_key=%s&language=ru-RU&query=%s&page=%d", endpoint, s.tmdbAPIKey, url.QueryEscape(query), page)
	resp, err := http.Get(url)
	if err != nil {
		return PersonSearchResult{}, err
	}
	defer resp.Body.Close()
	body, err := io.ReadAll(resp.Body)
	if err != nil {
		return PersonSearchResult{}, err
	}
	var tmdbResp struct {
		Page         int `json:"page"`
		TotalPages   int `json:"total_pages"`
		TotalResults int `json:"total_results"`
		Results []struct {
			ID                   int     `json:"id"`
			Name                 string  `json:"name"`
			KnownForDepartment   string  `json:"known_for_department"`
			ProfilePath          string  `json:"profile_path"`
			Popularity           float64 `json:"popularity"`
			KnownFor []struct {
				ID         int    `json:"id"`
				MediaType  string `json:"media_type"`
				Title      string `json:"title"`
				Name       string `json:"name"`
				PosterPath string `json:"poster_path"`
			} `json:"known_for"`
		} `json:"results"`
	}
	if err := json.Unmarshal(body, &tmdbResp); err != nil {
		return PersonSearchResult{}, err
	}
	var results []PersonDTO
	for _, r := range tmdbResp.Results {
		knownFor := make([]PersonKnownForDTO, 0, len(r.KnownFor))
		for _, kf := range r.KnownFor {
			knownFor = append(knownFor, PersonKnownForDTO{
				ID:         kf.ID,
				MediaType:  kf.MediaType,
				Title:      kf.Title,
				Name:       kf.Name,
				PosterPath: kf.PosterPath,
			})
		}
		results = append(results, PersonDTO{
			ID:                 r.ID,
			Name:               r.Name,
			KnownForDepartment: r.KnownForDepartment,
			ProfilePath:        r.ProfilePath,
			Popularity:         r.Popularity,
			KnownFor:           knownFor,
		})
	}
	return PersonSearchResult{
		Results:      results,
		Page:         tmdbResp.Page,
		TotalPages:   tmdbResp.TotalPages,
		TotalResults: tmdbResp.TotalResults,
	}, nil
}
type PersonDetailDTO struct {
	ID                 int                  `json:"id"`
	Name               string               `json:"name"`
	KnownForDepartment string               `json:"known_for_department"`
	ProfilePath        string               `json:"profile_path,omitempty"`
	Birthday           string               `json:"birthday,omitempty"`
	Deathday           string               `json:"deathday,omitempty"`
	PlaceOfBirth       string               `json:"place_of_birth,omitempty"`
	Biography          string               `json:"biography,omitempty"`
	Popularity         float64              `json:"popularity,omitempty"`
	Credits            []PersonCreditDTO     `json:"credits,omitempty"`
}
type PersonCreditDTO struct {
	ID         int     `json:"id"`
	MediaType  string  `json:"media_type"`
	Title      string  `json:"title"`
	PosterPath string  `json:"poster_path,omitempty"`
	Year       int     `json:"year,omitempty"`
	Rating     float64 `json:"rating,omitempty"`
	Character  string  `json:"character,omitempty"`
}
func (s *ContentService) GetPersonDetails(id uint) (*PersonDetailDTO, error) {
	if s.tmdbAPIKey == "" {
		return nil, errors.New("TMDB API key not configured")
	}
	type tmdbPersonResp struct {
		ID                 int     `json:"id"`
		Name               string  `json:"name"`
		KnownForDepartment string  `json:"known_for_department"`
		ProfilePath        string  `json:"profile_path"`
		Birthday           string  `json:"birthday"`
		Deathday           string  `json:"deathday"`
		PlaceOfBirth       string  `json:"place_of_birth"`
		Biography          string  `json:"biography"`
		Popularity         float64 `json:"popularity"`
		CombinedCredits struct {
			Cast []struct {
				ID          int     `json:"id"`
				MediaType   string  `json:"media_type"`
				Title       string  `json:"title"`
				Name        string  `json:"name"`
				PosterPath  string  `json:"poster_path"`
				ReleaseDate string  `json:"release_date"`
				FirstAirDate string `json:"first_air_date"`
				VoteAverage float64 `json:"vote_average"`
				Character   string  `json:"character"`
				Popularity  float64 `json:"popularity"`
			} `json:"cast"`
		} `json:"combined_credits"`
	}
	url := fmt.Sprintf(
		"https://api.themoviedb.org/3/person/%d?api_key=%s&language=ru-RU&append_to_response=combined_credits",
		id, s.tmdbAPIKey,
	)
	resp, err := http.Get(url)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	if resp.StatusCode == http.StatusNotFound {
		return nil, errors.New("person not found")
	}
	var data tmdbPersonResp
	if err := json.NewDecoder(resp.Body).Decode(&data); err != nil {
		return nil, err
	}
	cast := data.CombinedCredits.Cast
	for i := 0; i < len(cast); i++ {
		for j := i + 1; j < len(cast); j++ {
			if cast[j].Popularity > cast[i].Popularity {
				cast[i], cast[j] = cast[j], cast[i]
			}
		}
	}
	credits := make([]PersonCreditDTO, 0, len(cast))
	for _, c := range cast {
		title := c.Title
		if title == "" {
			title = c.Name
		}
		year := 0
		date := c.ReleaseDate
		if c.MediaType == "tv" {
			date = c.FirstAirDate
		}
		if len(date) >= 4 {
			y, _ := strconv.Atoi(date[0:4])
			year = y
		}
		credits = append(credits, PersonCreditDTO{
			ID:         c.ID,
			MediaType:  c.MediaType,
			Title:      title,
			PosterPath: c.PosterPath,
			Year:       year,
			Rating:     c.VoteAverage,
			Character:  c.Character,
		})
	}
	return &PersonDetailDTO{
		ID:                 data.ID,
		Name:               data.Name,
		KnownForDepartment: data.KnownForDepartment,
		ProfilePath:        data.ProfilePath,
		Birthday:           data.Birthday,
		Deathday:           data.Deathday,
		PlaceOfBirth:       data.PlaceOfBirth,
		Biography:          data.Biography,
		Popularity:         data.Popularity,
		Credits:            credits,
	}, nil
}
func min(a, b int) int {
	if a < b {
		return a
	}
	return b
}
type EnrichedUserContent struct {
	ID          uint                    `json:"id"`
	UserID      uint                    `json:"user_id"`
	ContentType models.UserContentType  `json:"content_type"`
	ContentID   uint                    `json:"content_id"`
	Status      models.UserContentStatus `json:"status"`
	Rating      int                     `json:"rating"`
	Review      string                  `json:"review"`
	CreatedAt   string                  `json:"created_at"`
	UpdatedAt   string                  `json:"updated_at"`
	Title      string `json:"title"`
	PosterPath string `json:"poster_path"`
	Year       int    `json:"year"`
	Genre      string `json:"genre"`
}
func (s *ContentService) AddUserContent(
	userID uint,
	contentType models.UserContentType,
	contentID uint,
	status models.UserContentStatus,
	rating int,
	review string,
) (*models.UserContent, error) {
	existing, _ := s.userContentRepo.FindByUserAndContent(userID, contentType, contentID)
	if existing != nil {
		return nil, errors.New("этот элемент уже в библиотеке")
	}
	item := &models.UserContent{
		UserID:      userID,
		ContentType: contentType,
		ContentID:   contentID,
		Status:      status,
		Rating:      rating,
		Review:      review,
	}
	if err := s.userContentRepo.Create(item); err != nil {
		return nil, err
	}
	return item, nil
}
func (s *ContentService) ListUserContent(userID uint) ([]models.UserContent, error) {
	return s.userContentRepo.FindByUser(userID)
}
func (s *ContentService) ListUserContentEnriched(userID uint) ([]EnrichedUserContent, error) {
	items, err := s.userContentRepo.FindByUser(userID)
	if err != nil {
		return nil, err
	}
	result := make([]EnrichedUserContent, 0, len(items))
	for _, it := range items {
		e := EnrichedUserContent{
			ID:          it.ID,
			UserID:      it.UserID,
			ContentType: it.ContentType,
			ContentID:   it.ContentID,
			Status:      it.Status,
			Rating:      it.Rating,
			Review:      it.Review,
			CreatedAt:   it.CreatedAt.Format("2006-01-02T15:04:05Z"),
			UpdatedAt:   it.UpdatedAt.Format("2006-01-02T15:04:05Z"),
		}
		if s.tmdbAPIKey != "" {
			if it.ContentType == models.ContentTypeMovie {
				detail, err2 := s.GetMovieDetails(it.ContentID)
				if err2 == nil && detail != nil {
					e.Title = detail.Title
					e.PosterPath = detail.PosterPath
					e.Year = detail.Year
					if len(detail.Genres) > 0 {
						e.Genre = detail.Genres[0]
					}
				}
			} else if it.ContentType == models.ContentTypeSeries {
				detail, err2 := s.GetSeriesDetails(it.ContentID)
				if err2 == nil && detail != nil {
					e.Title = detail.Title
					e.PosterPath = detail.PosterPath
					e.Year = detail.Year
					if len(detail.Genres) > 0 {
						e.Genre = detail.Genres[0]
					}
				}
			}
		}
		if e.Title == "" {
			e.Title = string(it.ContentType) + " #" + strconv.Itoa(int(it.ContentID))
		}
		result = append(result, e)
	}
	return result, nil
}
func (s *ContentService) UpdateUserContent(
	userID uint,
	id uint,
	status models.UserContentStatus,
	rating int,
	review string,
) (*models.UserContent, error) {
	item, err := s.userContentRepo.FindByID(id)
	if err != nil {
		return nil, err
	}
	if item.UserID != userID {
		return nil, errors.New("not allowed to modify this item")
	}
	item.Status = status
	item.Rating = rating
	item.Review = review
	if err := s.userContentRepo.Update(item); err != nil {
		return nil, err
	}
	return item, nil
}
func (s *ContentService) DeleteUserContent(userID uint, id uint) error {
	item, err := s.userContentRepo.FindByID(id)
	if err != nil {
		return err
	}
	if item.UserID != userID {
		return errors.New("not allowed to delete this item")
	}
	return s.userContentRepo.Delete(id)
}
