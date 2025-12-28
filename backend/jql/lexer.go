package jql

import "github.com/alecthomas/participle/v2/lexer"

// Custom lexer definition
var jqlLexer = lexer.MustSimple([]lexer.SimpleRule{
	{Name: "Keyword", Pattern: `(?i)\b(AND|OR|NOT|IN|ORDER|BY|ASC|DESC)\b`},
	{Name: "Ident", Pattern: `[a-zA-Z_][a-zA-Z0-9_\.]*`},
	{Name: "String", Pattern: `"(?:\\.|[^"])*"|'(?:\\.|[^'])*'`},
	{Name: "Operator", Pattern: `!=|>=|<=|[=><~]`},
	{Name: "Punct", Pattern: `[(),]`},
	{Name: "whitespace", Pattern: `\s+`},
})
