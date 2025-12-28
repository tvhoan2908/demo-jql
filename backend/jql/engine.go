package jql

import (
	"context"
	"encoding/json"
	"fmt"
	"strings"

	"github.com/alecthomas/participle/v2"
	"github.com/elastic/go-elasticsearch/v8"
)

type JQLEngine struct {
	es     *elasticsearch.Client
	parser *participle.Parser[Query]
}

type JQLRequest struct {
	Query string `json:"query" binding:"required"`
	Index string `json:"index"`
	Size  int    `json:"size"`
}

type JQLResponse struct {
	Total         int64                    `json:"total"`
	Hits          []map[string]interface{} `json:"hits"`
	Query         string                   `json:"query"`
	ESQuery       map[string]interface{}   `json:"esQuery"`
	ExecutionTime float64                  `json:"executionTime"`
}

func NewJQLEngine(es *elasticsearch.Client) (*JQLEngine, error) {
	parser, err := participle.Build[Query](
		participle.Lexer(jqlLexer),
		participle.Elide("whitespace"),
		participle.CaseInsensitive("Keyword"),
	)
	if err != nil {
		return nil, err
	}

	return &JQLEngine{es: es, parser: parser}, nil
}

func (e *JQLEngine) Parse(jql string) (*Query, error) {
	query, err := e.parser.ParseString("", jql)
	if err != nil {
		return nil, fmt.Errorf("parse error: %w", err)
	}
	return query, nil
}

func (e *JQLEngine) GetEsQuery(query *Query) map[string]any {
	builder := NewKQLQueryBuilder()
	return builder.Build(query)
}

func (e *JQLEngine) Execute(index, jql string) (map[string]any, error) {
	// Parse JQL
	query, err := e.Parse(jql)
	if err != nil {
		return nil, err
	}

	builder := NewKQLQueryBuilder()
	esQuery := builder.Build(query)

	data, _ := json.MarshalIndent(esQuery, "", "  ")
	fmt.Println("Elasticsearch DSL:")
	fmt.Println(string(data))

	var buf strings.Builder
	json.NewEncoder(&buf).Encode(esQuery)

	res, err := e.es.Search(
		e.es.Search.WithContext(context.Background()),
		e.es.Search.WithIndex(index),
		e.es.Search.WithBody(strings.NewReader(buf.String())),
		e.es.Search.WithPretty(),
	)
	if err != nil {
		return nil, err
	}
	defer res.Body.Close()

	var result map[string]any
	if err := json.NewDecoder(res.Body).Decode(&result); err != nil {
		return nil, err
	}

	return result, nil
}
