package handlers

import (
	"net/http"

	"github.com/labstack/echo/v4"
)

func (h *Handler) GetFieldsHandler(c echo.Context) error {
	fields := []string{
		"title",
		"description",
		"status",
		"priority",
		"assignee",
		"reporter",
		"created",
		"updated",
		"labels",
		"component",
		"version",
	}
	return c.JSON(http.StatusOK, fields)
}
