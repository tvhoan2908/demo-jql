package main

import (
	"encoding/json"
	"fmt"
	"go-jql/handlers"
	"go-jql/jql"
	"net/http"
	"strings"
	"time"

	"github.com/elastic/go-elasticsearch/v8"
	"github.com/go-playground/validator/v10"
	"github.com/labstack/echo/v4"
	"github.com/labstack/echo/v4/middleware"
)

type (
	CustomBinder struct{}
)

var (
	validate = validator.New()
)

func NewBinder() *CustomBinder {
	return &CustomBinder{}
}

func (cb *CustomBinder) Bind(req any, c echo.Context) error {
	db := new(echo.DefaultBinder)
	if err := db.Bind(req, c); err != nil {
		return err
	}

	if err := validate.Struct(req); err != nil {
		return echo.NewHTTPError(http.StatusBadRequest, err.Error())
	}

	return nil
}

func main() {
	cfg := elasticsearch.Config{
		Addresses: []string{
			"http://localhost:9202",
		},
		// Retry configuration
		MaxRetries:    5,
		RetryOnStatus: []int{502, 503, 504, 429},
		RetryBackoff: func(i int) time.Duration {
			return time.Duration(i) * 100 * time.Millisecond
		},
	}

	esClient, err := elasticsearch.NewClient(cfg)
	if err != nil {
		panic(err)
	}
	esEngine, err := jql.NewJQLEngine(esClient)
	if err != nil {
		panic(err)
	}
	handler := handlers.NewHandler(esEngine)

	e := echo.New()
	e.Use(middleware.CORS())
	e.Binder = NewBinder()
	gJQL := e.Group("/jql")
	gJQL.POST("/execute", handler.Execute)
	gJQL.GET("/fields", handler.GetFieldsHandler)
	gJQL.GET("/fields/suggest", handler.SuggestValue)

	e.Logger.Fatal(e.Start(":1323"))
}

// Helper functions
func createSampleData(es *elasticsearch.Client) {
	indexName := "issues"

	// Delete if exists
	es.Indices.Delete([]string{indexName})

	// Create with mapping
	mapping := `{
		"mappings": {
			"properties": {
				"title": {"type": "text"},
				"description": {"type": "text"},
				"status": {"type": "keyword"},
				"priority": {"type": "keyword"},
				"assignee": {"type": "keyword"},
				"reporter": {"type": "keyword"},
				"created": {"type": "date"},
				"updated": {"type": "date"}
			}
		}
	}`

	res, err := es.Indices.Create(
		indexName,
		es.Indices.Create.WithBody(strings.NewReader(mapping)),
	)
	if err != nil {
		fmt.Printf("Error creating index: %s\n", err)
		return
	}
	res.Body.Close()

	// Sample documents
	docs := []map[string]interface{}{
		{
			"title":       "Fix critical login bug",
			"description": "Users cannot login after password reset",
			"status":      "open",
			"priority":    "high",
			"assignee":    "john",
			"reporter":    "admin",
			"created":     time.Now().Format(time.RFC3339),
		},
		{
			"title":       "Update API documentation",
			"description": "Add examples for new endpoints",
			"status":      "in-progress",
			"priority":    "medium",
			"assignee":    "jane",
			"reporter":    "john",
			"created":     time.Now().Add(-24 * time.Hour).Format(time.RFC3339),
		},
		{
			"title":       "Performance bug in search API",
			"description": "Search queries are slow with large datasets",
			"status":      "open",
			"priority":    "high",
			"assignee":    "john",
			"reporter":    "jane",
			"created":     time.Now().Add(-2 * 24 * time.Hour).Format(time.RFC3339),
		},
		{
			"title":       "Add user profile feature",
			"description": "Allow users to customize their profiles",
			"status":      "closed",
			"priority":    "low",
			"assignee":    "jane",
			"reporter":    "admin",
			"created":     time.Now().Add(-7 * 24 * time.Hour).Format(time.RFC3339),
		},
		{
			"title":       "Database migration bug",
			"description": "Migration fails on production",
			"status":      "open",
			"priority":    "critical",
			"assignee":    "john",
			"reporter":    "admin",
			"created":     time.Now().Add(-1 * time.Hour).Format(time.RFC3339),
		},
	}

	for _, doc := range docs {
		var buf strings.Builder
		json.NewEncoder(&buf).Encode(doc)

		res, err := es.Index(
			indexName,
			strings.NewReader(buf.String()),
			es.Index.WithRefresh("true"),
		)
		if err != nil {
			fmt.Printf("Error indexing document: %s\n", err)
			continue
		}
		res.Body.Close()
	}

	fmt.Println("✓ Sample data created successfully!\n")
}
