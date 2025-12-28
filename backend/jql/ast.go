package jql

// JQL Grammar Definition
type Query struct {
	Expression *OrExpression `@@`
	OrderBy    *OrderBy      `[ @@ ]`
}

type OrderBy struct {
	Field string `"ORDER" "BY" @Ident`
	Dir   string `[ @("ASC" | "DESC") ]`
}

type OrExpression struct {
	Left  *AndExpression   `@@`
	Right []*AndExpression `( "OR" @@ )*`
}

type AndExpression struct {
	Left  *NotExpression   `@@`
	Right []*NotExpression `( "AND" @@ )*`
}

type NotExpression struct {
	Not   bool        `[ @"NOT" ]`
	Inner *Comparison `@@`
}

type Comparison struct {
	Parenthesized *OrExpression `  "(" @@ ")"`
	Field         string        `| @Ident`
	Operator      string        `  [ @( "=" | "!=" | ">" | ">=" | "<" | "<=" | "~" | "IN" )`
	Value         *Value        `    @@ ]`
}

type Value struct {
	String string   `  @(String | Ident)`
	List   []string `| "(" @(String | Ident) ( "," @(String | Ident) )* ")"`
}
