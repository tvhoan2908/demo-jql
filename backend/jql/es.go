package jql

import "strings"

type KQLQueryBuilder struct{}

func (b *KQLQueryBuilder) Build(q *Query) map[string]any {
	query := map[string]any{
		"query": b.buildOr(q.Expression),
	}

	if q.OrderBy != nil {
		dir := "asc"
		if q.OrderBy.Dir != "" {
			dir = strings.ToLower(q.OrderBy.Dir)
		}

		query["sort"] = []map[string]any{
			{
				q.OrderBy.Field: map[string]any{
					"order": dir,
				},
			},
		}
	}

	return query
}

func (b *KQLQueryBuilder) buildOr(expr *OrExpression) map[string]any {
	if len(expr.Right) == 0 {
		return b.buildAnd(expr.Left)
	}

	should := []map[string]any{
		b.buildAnd(expr.Left),
	}

	for _, r := range expr.Right {
		should = append(should, b.buildAnd(r))
	}

	return map[string]any{
		"bool": map[string]any{
			"should":               should,
			"minimum_should_match": 1,
		},
	}
}

func (b *KQLQueryBuilder) buildAnd(expr *AndExpression) map[string]any {
	filters := []map[string]any{
		b.buildNot(expr.Left),
	}

	for _, r := range expr.Right {
		filters = append(filters, b.buildNot(r))
	}

	if len(filters) == 1 {
		return filters[0]
	}

	return map[string]any{
		"bool": map[string]any{
			"filter": filters,
		},
	}
}

func (b *KQLQueryBuilder) buildNot(expr *NotExpression) map[string]any {
	inner := b.buildComparison(expr.Inner)

	if !expr.Not {
		return inner
	}

	return map[string]any{
		"bool": map[string]any{
			"must_not": []map[string]any{inner},
		},
	}
}

func (b *KQLQueryBuilder) buildComparison(c *Comparison) map[string]any {

	if c.Parenthesized != nil {
		return b.buildOr(c.Parenthesized)
	}

	if strings.EqualFold(c.Operator, "IN") {
		values := make([]string, 0, len(c.Value.List))
		for _, v := range c.Value.List {
			values = append(values, strings.Trim(v, `"'`))
		}

		return map[string]any{
			"terms": map[string]any{
				c.Field: values,
			},
		}
	}

	value := strings.Trim(c.Value.String, `"'`)

	switch c.Operator {
	case "=":
		return map[string]any{
			"term": map[string]any{
				c.Field: value,
			},
		}

	case "!=":
		return map[string]any{
			"bool": map[string]any{
				"must_not": []map[string]any{
					{
						"term": map[string]any{
							c.Field: value,
						},
					},
				},
			},
		}

	case "~":
		return map[string]any{
			"match": map[string]any{
				c.Field: value,
			},
		}

	case ">", ">=", "<", "<=":
		op := map[string]string{
			">":  "gt",
			">=": "gte",
			"<":  "lt",
			"<=": "lte",
		}[c.Operator]

		return map[string]any{
			"range": map[string]any{
				c.Field: map[string]any{
					op: value,
				},
			},
		}
	}

	return nil
}

func NewKQLQueryBuilder() *KQLQueryBuilder {
	return &KQLQueryBuilder{}
}
