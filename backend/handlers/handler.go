package handlers

import "go-jql/jql"

type Handler struct {
	engine *jql.JQLEngine
}

func NewHandler(engine *jql.JQLEngine) *Handler {
	return &Handler{engine: engine}
}
