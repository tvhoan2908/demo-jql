package handlers

import (
	"net/http"

	"github.com/labstack/echo/v4"
)

type SuggestValueRequest struct {
	Field string `query:"field" validate:"required"`
}
type SuggestValueResponse struct {
	Field  string `json:"field"`
	Values []any  `json:"values"`
}

func (h *Handler) SuggestValue(c echo.Context) error {
	req := new(SuggestValueRequest)
	if err := c.Bind(req); err != nil {
		return echo.NewHTTPError(http.StatusBadRequest, err.Error())
	}

	// Fake
	return c.JSON(http.StatusOK, SuggestValueResponse{
		Field:  "status",
		Values: []any{"open", "in-progress", "done"},
	})
}
