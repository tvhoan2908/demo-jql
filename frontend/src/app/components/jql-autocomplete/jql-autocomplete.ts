import { Component, ElementRef, HostListener, ViewChild } from '@angular/core';
import { Jql } from '../../services/jql';
import { FormsModule } from '@angular/forms';

interface Field {
  name: string;
  type: 'keyword' | 'text' | 'date';
  values: string[];
}

interface Suggestion {
  text: string;
  type: 'field' | 'operator' | 'value' | 'logical';
  description: string;
  icon: string;
}

interface Context {
  type: 'field' | 'operator' | 'value' | 'logical';
  field?: Field;
  operator?: string;
  partial?: string;
}

@Component({
  selector: 'app-jql-autocomplete',
  imports: [FormsModule],
  templateUrl: './jql-autocomplete.html',
  styleUrl: './jql-autocomplete.scss',
})
export class JqlAutocomplete {
  @ViewChild('queryInput') queryInput!: ElementRef<HTMLTextAreaElement>;

  query = '';
  suggestions: Suggestion[] = [];
  showSuggestions = false;
  selectedIndex = 0;
  cursorPosition = 0;

  fields: Field[] = [
    { name: 'status', type: 'keyword', values: ['open', 'in-progress', 'closed', 'resolved', 'blocked'] },
    { name: 'priority', type: 'keyword', values: ['low', 'medium', 'high', 'critical'] },
    { name: 'assignee', type: 'keyword', values: ['john', 'jane', 'alice', 'bob'] },
    { name: 'reporter', type: 'keyword', values: ['admin', 'john', 'jane'] },
    { name: 'title', type: 'text', values: [] },
    { name: 'description', type: 'text', values: [] },
    { name: 'created', type: 'date', values: [] },
    { name: 'updated', type: 'date', values: [] },
  ];

  operators = {
    keyword: ['=', '!=', 'IN'],
    text: ['~', '=', '!='],
    date: ['=', '!=', '>', '>=', '<', '<='],
    all: ['=', '!=', '>', '>=', '<', '<=', '~', 'IN']
  };

  logicalOperators = ['AND', 'OR', 'NOT'];

  sampleQueries = [
    'status = "open"',
    'priority = "high" AND status != "closed"',
    'assignee = "john" OR assignee = "jane"',
    'title ~ "bug" AND priority = "critical"'
  ];

  constructor(private jqlService: Jql) {}

  // Parse context at cursor position
  getContext(text: string, position: number): Context {
    const beforeCursor = text.substring(0, position);
    const lastWord = beforeCursor.split(/\s+/).pop() || '';
    
    // Check if we're after a field name (looking for operator)
    const fieldMatch = beforeCursor.match(/(\w+)\s*$/);
    if (fieldMatch) {
      const potentialField = fieldMatch[1];
      const field = this.fields.find(f => f.name === potentialField);
      if (field && beforeCursor.match(new RegExp(`\\b${potentialField}\\b\\s*$`))) {
        return { type: 'operator', field: field };
      }
    }

    // Check if we're after an operator (looking for value)
    const operatorMatch = beforeCursor.match(/(\w+)\s*(=|!=|>|>=|<|<=|~|IN)\s*"?([^"]*)$/);
    if (operatorMatch) {
      const fieldName = operatorMatch[1];
      const operator = operatorMatch[2];
      const field = this.fields.find(f => f.name === fieldName);
      if (field) {
        return { type: 'value', field: field, operator: operator };
      }
    }

    // Check if we're in a quote (looking for value)
    const inQuote = (beforeCursor.match(/"/g) || []).length % 2 === 1;
    if (inQuote) {
      const fieldMatch = beforeCursor.match(/(\w+)\s*(?:=|!=|~)\s*"([^"]*)$/);
      if (fieldMatch) {
        const field = this.fields.find(f => f.name === fieldMatch[1]);
        if (field) {
          return { type: 'value', field: field };
        }
      }
    }

    // Check if we're after a complete condition (looking for logical operator)
    const completeConditionMatch = beforeCursor.match(/(\w+)\s*(?:=|!=|>|>=|<|<=|~)\s*"[^"]*"\s*$/);
    if (completeConditionMatch) {
      return { type: 'logical' };
    }

    // Check if we're typing a logical operator
    const partialLogicalMatch = beforeCursor.match(/\s+(A|AN|O|OR|N|NO|NOT)\s*$/i);
    if (partialLogicalMatch) {
      return { type: 'logical', partial: partialLogicalMatch[1] };
    }

    // Check if we just finished a logical operator (looking for field)
    if (beforeCursor.match(/\s+(AND|OR|NOT)\s+$/i)) {
      return { type: 'field' };
    }

    // Default: suggest fields
    return { type: 'field', partial: lastWord };
  }

  // Generate suggestions based on context
  generateSuggestions(context: Context): Suggestion[] {
    switch (context.type) {
      case 'field':
        return this.fields
          .filter(f => !context.partial || f.name.toLowerCase().startsWith(context.partial.toLowerCase()))
          .map(f => ({
            text: f.name,
            type: 'field' as const,
            description: `${f.type} field`,
            icon: '🏷️'
          }));

      case 'operator':
        if (!context.field) return [];
        const fieldOperators = this.operators[context.field.type] || this.operators.all;
        return fieldOperators.map(op => ({
          text: op,
          type: 'operator' as const,
          description: this.getOperatorDescription(op),
          icon: '⚡'
        }));

      case 'value':
        if (!context.field) return [];
        if (context.field.values.length > 0) {
          return context.field.values.map(val => ({
            text: `"${val}"`,
            type: 'value' as const,
            description: `${context.field!.name} value`,
            icon: '💎'
          }));
        }
        // For text fields or date fields, provide examples
        if (context.field.type === 'text') {
          return [{
            text: '"enter text here"',
            type: 'value' as const,
            description: 'Text value',
            icon: '📝'
          }];
        }
        if (context.field.type === 'date') {
          return [
            { text: '"2025-12-28"', type: 'value' as const, description: 'Date (YYYY-MM-DD)', icon: '📅' },
            { text: '"2025-12-01"', type: 'value' as const, description: 'First of month', icon: '📅' }
          ];
        }
        return [];

      case 'logical':
        return this.logicalOperators
          .filter(op => !context.partial || op.startsWith(context.partial.toUpperCase()))
          .map(op => ({
            text: op,
            type: 'logical' as const,
            description: this.getLogicalDescription(op),
            icon: '🔗'
          }));

      default:
        return [];
    }
  }

  getOperatorDescription(op: string): string {
    const descriptions: { [key: string]: string } = {
      '=': 'Equal to',
      '!=': 'Not equal to',
      '>': 'Greater than',
      '>=': 'Greater than or equal',
      '<': 'Less than',
      '<=': 'Less than or equal',
      '~': 'Contains (text search)',
      'IN': 'In list'
    };
    return descriptions[op] || '';
  }

  getLogicalDescription(op: string): string {
    const descriptions: { [key: string]: string } = {
      'AND': 'Both conditions must be true',
      'OR': 'Either condition must be true',
      'NOT': 'Negate the condition'
    };
    return descriptions[op] || '';
  }

  // Handle input change
  onInputChange(event: Event): void {
    const textarea = event.target as HTMLTextAreaElement;
    this.query = textarea.value;
    this.cursorPosition = textarea.selectionStart;

    this.updateSuggestions();
  }

  // Handle cursor position change
  onCursorChange(event: Event): void {
    const textarea = event.target as HTMLTextAreaElement;
    this.cursorPosition = textarea.selectionStart;

    if (document.activeElement === textarea) {
      this.updateSuggestions();
    }
  }

  // Update suggestions based on current context
  updateSuggestions(): void {
    const context = this.getContext(this.query, this.cursorPosition);
    this.suggestions = this.generateSuggestions(context);
    this.showSuggestions = this.suggestions.length > 0;
    this.selectedIndex = 0;
  }

  // Insert suggestion at cursor position
  insertSuggestion(suggestion: Suggestion): void {
    const beforeCursor = this.query.substring(0, this.cursorPosition);
    const afterCursor = this.query.substring(this.cursorPosition);
    
    let newQuery = '';
    let newCursorPos = this.cursorPosition;

    // Determine what to replace based on suggestion type
    if (suggestion.type === 'field') {
      // Replace the partial field name
      const match = beforeCursor.match(/(\w*)$/);
      if (match) {
        const toReplace = match[1];
        newQuery = beforeCursor.slice(0, -toReplace.length) + suggestion.text + ' ' + afterCursor;
        newCursorPos = beforeCursor.slice(0, -toReplace.length).length + suggestion.text.length + 1;
      } else {
        newQuery = beforeCursor + suggestion.text + ' ' + afterCursor;
        newCursorPos = beforeCursor.length + suggestion.text.length + 1;
      }
    } else if (suggestion.type === 'operator') {
      newQuery = beforeCursor + suggestion.text + ' ' + afterCursor;
      newCursorPos = beforeCursor.length + suggestion.text.length + 1;
    } else if (suggestion.type === 'value') {
      // Check if we're already in quotes
      const inQuote = (beforeCursor.match(/"/g) || []).length % 2 === 1;
      if (inQuote) {
        // Remove the opening quote from suggestion and close it
        const value = suggestion.text.replace(/^"/, '').replace(/"$/, '');
        newQuery = beforeCursor + value + '"' + afterCursor;
        newCursorPos = beforeCursor.length + value.length + 1;
      } else {
        newQuery = beforeCursor + suggestion.text + ' ' + afterCursor;
        newCursorPos = beforeCursor.length + suggestion.text.length + 1;
      }
    } else if (suggestion.type === 'logical') {
      // Replace partial logical operator
      const match = beforeCursor.match(/\s+(A|AN|O|OR|N|NO|NOT)\s*$/i);
      if (match) {
        newQuery = beforeCursor.slice(0, -match[0].length) + ' ' + suggestion.text + ' ' + afterCursor;
        newCursorPos = beforeCursor.slice(0, -match[0].length).length + suggestion.text.length + 2;
      } else {
        newQuery = beforeCursor + suggestion.text + ' ' + afterCursor;
        newCursorPos = beforeCursor.length + suggestion.text.length + 1;
      }
    }

    this.query = newQuery;
    this.showSuggestions = false;

    // Set cursor position after state update
    setTimeout(() => {
      if (this.queryInput) {
        const textarea = this.queryInput.nativeElement;
        textarea.focus();
        textarea.setSelectionRange(newCursorPos, newCursorPos);
        this.cursorPosition = newCursorPos;
      }
    }, 0);
  }

  // Keyboard navigation
  @HostListener('document:keydown', ['$event'])
  onKeyDown(event: KeyboardEvent): void {
    if (!this.showSuggestions || this.suggestions.length === 0) {
      if (event.key === 'Enter' && event.ctrlKey) {
        this.executeQuery();
      }
      return;
    }

    // Only handle if focus is on textarea
    if (document.activeElement !== this.queryInput?.nativeElement) {
      return;
    }

    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        this.selectedIndex = (this.selectedIndex + 1) % this.suggestions.length;
        break;
      case 'ArrowUp':
        event.preventDefault();
        this.selectedIndex = (this.selectedIndex - 1 + this.suggestions.length) % this.suggestions.length;
        break;
      case 'Tab':
      case 'Enter':
        if (!event.shiftKey && this.showSuggestions) {
          event.preventDefault();
          this.insertSuggestion(this.suggestions[this.selectedIndex]);
        }
        break;
      case 'Escape':
        event.preventDefault();
        this.showSuggestions = false;
        break;
    }
  }

  onFocus(): void {
    this.updateSuggestions();
  }

  onBlur(): void {
    // Delay to allow click on suggestions
    setTimeout(() => {
      this.showSuggestions = false;
    }, 200);
  }

  applySampleQuery(query: string): void {
    this.query = query;
    this.showSuggestions = false;
  }

  executeQuery(): void {
    if (!this.query.trim()) return;

    this.jqlService.executeQuery({ query: this.query, size: 50 }).subscribe({
      next: (response) => {
        console.log('Query results:', response);
        // Navigate to results or show in modal
      },
      error: (err) => {
        console.error('Query error:', err);
      }
    });
  }

  clearQuery(): void {
    this.query = '';
    this.suggestions = [];
    this.showSuggestions = false;
  }
}
