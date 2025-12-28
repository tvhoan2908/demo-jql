package handlers

import (
	"fmt"
	"net/http"

	"github.com/labstack/echo/v4"
)

type (
	JQLRequest struct {
		Query string `json:"query" validate:"required"`
		Size  int    `json:"size"`
	}
	JQLResponse struct {
		Result        map[string]any         `json:"hits"`
		Query         string                 `json:"query"`
		ESQuery       map[string]interface{} `json:"esQuery"`
		ExecutionTime float64                `json:"executionTime"`
	}
)

func (h *Handler) Execute(c echo.Context) error {
	req := new(JQLRequest)
	if err := c.Bind(req); err != nil {
		return echo.NewHTTPError(http.StatusBadRequest, err.Error())
	}

	// Parse JQL query
	query, err := h.engine.Parse(req.Query)
	if err != nil {
		return echo.NewHTTPError(http.StatusBadRequest, fmt.Errorf("JQL parse error: %v", err))
	}
	esQuery := h.engine.GetEsQuery(query)
	result, err := h.engine.Execute("issues", req.Query)
	if err != nil {
		return echo.NewHTTPError(http.StatusBadRequest, fmt.Errorf("JQL execute error: %v", err))
	}

	return c.JSON(http.StatusOK, JQLResponse{
		Query:   req.Query,
		ESQuery: esQuery,
		Result:  result,
	})
}
